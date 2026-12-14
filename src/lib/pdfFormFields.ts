import {
  PDFCheckBox, PDFDict, PDFDocument, PDFDropdown, PDFName, PDFRadioGroup, PDFSignature,
  PDFTextField, StandardFonts, type PDFField, type PDFFont,
} from 'pdf-lib';

export interface FormDraft {
  name: string;
  type: 'text' | 'checkbox' | 'choice' | 'unsupported';
  value: string;
  initial: string;
  readOnly: boolean;
  options?: string[];
  multiline?: boolean;
  maxLength?: number;
}

function describeField(field: PDFField): FormDraft {
  const name = field.getName();
  const readOnly = field.isReadOnly();
  if (field instanceof PDFTextField && !field.isRichFormatted() && !field.isPassword() && !field.isFileSelector()) {
    const value = field.getText() ?? '';
    return { name, readOnly, value, initial: value, type: 'text', multiline: field.isMultiline(), maxLength: field.getMaxLength() };
  }
  if (field instanceof PDFCheckBox) {
    const value = String(field.isChecked());
    return { name, readOnly, value, initial: value, type: 'checkbox' };
  }
  if (field instanceof PDFRadioGroup || (field instanceof PDFDropdown && !field.isMultiselect() && !field.isEditable())) {
    const selected = field.getSelected();
    const value = (typeof selected === 'string' ? selected : selected?.[0]) ?? '';
    return { name, readOnly, value, initial: value, type: 'choice', options: field.getOptions() };
  }
  return { name, readOnly: true, value: '', initial: '', type: 'unsupported' };
}

async function openEditableForm(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  // PDFDocument.getForm() removes XFA data. Detect and refuse before calling it.
  const acro = doc.catalog.lookupMaybe(PDFName.of('AcroForm'), PDFDict);
  if (acro?.has(PDFName.of('XFA'))) {
    throw new Error('This PDF uses XFA forms. Use a reader that supports XFA; no copy was saved.');
  }
  const form = doc.getForm();
  if (form.getFields().some(field => field instanceof PDFSignature && field.acroField.dict.has(PDFName.of('V')))) {
    throw new Error('This form contains a digital signature. Editing would invalidate it. Keep the signed original and use an unsigned copy.');
  }
  return { doc, form };
}

export async function readFormDraft(bytes: Uint8Array): Promise<FormDraft[]> {
  const { form } = await openEditableForm(bytes);
  return form.getFields().map(describeField);
}

export async function saveFormDraft(bytes: Uint8Array, drafts: FormDraft[], flatten: boolean): Promise<Uint8Array> {
  const { doc, form } = await openEditableForm(bytes);
  const fields = form.getFields();
  if (flatten && fields.some(field => describeField(field).type === 'unsupported')) {
    throw new Error('This form has fields the tool cannot safely flatten. Uncheck Lock & flatten to keep them unchanged.');
  }
  let font: PDFFont | undefined;
  for (const draft of drafts) {
    if (draft.readOnly || draft.value === draft.initial) continue;
    const field = form.getField(draft.name);
    if (field.isReadOnly()) throw new Error(`“${draft.name}” is read-only.`);
    try {
      if (field instanceof PDFCheckBox) {
        if (draft.value === 'true') field.check(); else field.uncheck();
        field.defaultUpdateAppearances();
      } else if (field instanceof PDFTextField) {
        field.setText(draft.value);
        font ??= await doc.embedFont(StandardFonts.Helvetica);
        field.defaultUpdateAppearances(font);
      } else if (field instanceof PDFDropdown || field instanceof PDFRadioGroup) {
        if (draft.value === '') field.clear();
        else {
          if (!field.getOptions().includes(draft.value)) throw new Error('Choose an available option.');
          field.select(draft.value);
        }
        if (field instanceof PDFRadioGroup) field.defaultUpdateAppearances();
        else {
          font ??= await doc.embedFont(StandardFonts.Helvetica);
          field.defaultUpdateAppearances(font);
        }
      } else throw new Error('Unsupported field.');
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      if (/WinAnsi cannot encode/.test(message)) {
        throw new Error(`“${draft.name}” contains characters this tool cannot render. Keep the original and use a form editor with a compatible font. No PDF was saved.`);
      }
      throw new Error(`Could not update “${draft.name}”: ${message}`);
    }
  }
  if (flatten) {
    // Untouched appearances may use embedded fonts that Helvetica cannot
    // reproduce. A missing/unsupported appearance fails the whole export.
    form.flatten({ updateFieldAppearances: false });
  }
  return doc.save({ useObjectStreams: true, updateFieldAppearances: false });
}
