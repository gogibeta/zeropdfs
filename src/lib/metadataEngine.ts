// Metadata engine — ExifTool-style read + lossless clean, 100% client-side.
//
// Design: byte-level container surgery, never a pixel re-encode. That is
// what makes it fast (a 100 MB photo cleans in milliseconds), lossless
// (image data bytes are copied verbatim) and size-unlimited (no canvas,
// no decode). Formats: JPEG, PNG/APNG, GIF, WebP, TIFF/BigTIFF, DNG and
// camera RAW (CR2/NEF/ARW/ORF/RW2/PEF/SRF), HEIC/HEIF/AVIF, JPEG XL, BMP,
// ICO/CUR, PSD, SVG, TGA, QOI, PPM/PGM/PBM/PAM, Radiance HDR, OpenEXR,
// DDS and PDF.
//
// Clean modes mirror ExifTool: all (-all=), GPS only, EXIF only, XMP
// only, IPTC only, comments only; with keep-ICC and keep-orientation
// options. Where a container uses absolute offsets that must not move
// (HEIF/AVIF items, camera RAW), metadata payloads are overwritten in
// place instead of removed, so the file stays valid.

export interface MetaTag { group: string; name: string; value: string }
export interface MetaReport {
  format: string;
  mime: string;
  ext: string;
  width?: number;
  height?: number;
  tags: MetaTag[]; // File-group tags are structural, the rest is metadata
  metadataCount: number;
  groups: string[];
  gps?: { lat: number; lon: number };
  orientation?: number;
  notes: string[];
}
export type CleanMode = 'all' | 'gps' | 'exif' | 'xmp' | 'iptc' | 'comments';
export interface CleanOptions { mode: CleanMode; keepIcc: boolean; keepOrientation: boolean }
export interface CleanResult { bytes: Uint8Array; removed: string[]; notes: string[] }

const td = new TextDecoder('utf-8', { fatal: false });
const tdLatin = new TextDecoder('iso-8859-1');
export const ascii = (b: Uint8Array, o: number, n: number) => tdLatin.decode(b.subarray(o, o + n));
const u16be = (b: Uint8Array, o: number) => (b[o] << 8) | b[o + 1];
const u16le = (b: Uint8Array, o: number) => b[o] | (b[o + 1] << 8);
const u32be = (b: Uint8Array, o: number) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
const u32le = (b: Uint8Array, o: number) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
const startsWith = (b: Uint8Array, sig: number[], o = 0) => sig.every((v, i) => b[o + i] === v);
const strAt = (b: Uint8Array, o: number, s: string) => ascii(b, o, s.length) === s;

function concat(parts: Uint8Array[]): Uint8Array {
  let len = 0;
  for (const p of parts) len += p.length;
  const out = new Uint8Array(len);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

async function inflate(data: Uint8Array): Promise<Uint8Array | null> {
  const exact = data.byteOffset === 0 && data.byteLength === data.buffer.byteLength
    ? (data.buffer as ArrayBuffer)
    : data.slice().buffer;
  for (const fmt of ['deflate', 'deflate-raw'] as const) {
    try {
      const ds = new DecompressionStream(fmt);
      const buf = await new Response(new Blob([exact]).stream().pipeThrough(ds)).arrayBuffer();
      return new Uint8Array(buf);
    } catch { /* try next */ }
  }
  return null;
}

const cleanText = (s: string, max = 300) => {
  const t = s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '').trim();
  return t.length > max ? t.slice(0, max) + `… (${t.length} chars)` : t;
};
const safeCodePoint = (cp: number, fallback: string) =>
  Number.isInteger(cp) && cp >= 0 && cp <= 0x10ffff && !(cp >= 0xd800 && cp <= 0xdfff)
    ? String.fromCodePoint(cp)
    : fallback;
const xmlUnescape = (s: string) => s
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&apos;/g, "'")
  .replace(/&#x([0-9a-fA-F]+);/g, (m, h) => safeCodePoint(parseInt(h, 16), m))
  .replace(/&#(\d+);/g, (m, d) => safeCodePoint(parseInt(d, 10), m))
  .replace(/&amp;/g, '&');

// ---------------------------------------------------------------- TIFF core
const TYPE_SIZES: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8, 13: 4, 16: 8, 17: 8, 18: 8 };

const TIFF_TAGS: Record<number, string> = {
  254: 'NewSubfileType', 255: 'SubfileType', 256: 'ImageWidth', 257: 'ImageHeight', 258: 'BitsPerSample',
  259: 'Compression', 262: 'PhotometricInterpretation', 263: 'Threshholding', 264: 'CellWidth', 265: 'CellLength',
  266: 'FillOrder', 270: 'ImageDescription', 271: 'Make', 272: 'Model', 273: 'StripOffsets', 274: 'Orientation',
  277: 'SamplesPerPixel', 278: 'RowsPerStrip', 279: 'StripByteCounts', 280: 'MinSampleValue', 281: 'MaxSampleValue',
  282: 'XResolution', 283: 'YResolution', 284: 'PlanarConfiguration', 285: 'PageName', 286: 'XPosition', 287: 'YPosition',
  288: 'FreeOffsets', 289: 'FreeByteCounts', 290: 'GrayResponseUnit', 291: 'GrayResponseCurve', 292: 'T4Options',
  293: 'T6Options', 296: 'ResolutionUnit', 297: 'PageNumber', 300: 'ColorResponseUnit', 301: 'TransferFunction',
  305: 'Software', 306: 'ModifyDate', 315: 'Artist', 316: 'HostComputer', 317: 'Predictor', 318: 'WhitePoint',
  319: 'PrimaryChromaticities', 320: 'ColorMap', 321: 'HalftoneHints', 322: 'TileWidth', 323: 'TileLength',
  324: 'TileOffsets', 325: 'TileByteCounts', 326: 'BadFaxLines', 327: 'CleanFaxData', 328: 'ConsecutiveBadFaxLines',
  330: 'SubIFDs', 332: 'InkSet', 333: 'InkNames', 334: 'NumberOfInks', 336: 'DotRange', 337: 'TargetPrinter',
  338: 'ExtraSamples', 339: 'SampleFormat', 340: 'SMinSampleValue', 341: 'SMaxSampleValue', 342: 'TransferRange',
  343: 'ClipPath', 344: 'XClipPathUnits', 345: 'YClipPathUnits', 346: 'Indexed', 347: 'JPEGTables',
  512: 'JPEGProc', 513: 'JPEGInterchangeFormat', 514: 'JPEGInterchangeFormatLength', 515: 'JPEGRestartInterval',
  517: 'JPEGLosslessPredictors', 518: 'JPEGPointTransforms', 519: 'JPEGQTables', 520: 'JPEGDCTables', 521: 'JPEGACTables',
  529: 'YCbCrCoefficients', 530: 'YCbCrSubSampling', 531: 'YCbCrPositioning', 532: 'ReferenceBlackWhite',
  700: 'XMP', 18246: 'Rating', 18249: 'RatingPercent', 33421: 'CFARepeatPatternDim', 33422: 'CFAPattern',
  33432: 'Copyright', 33434: 'ExposureTime', 33437: 'FNumber', 33723: 'IPTC', 34016: 'Site', 34017: 'ColorSequence',
  34018: 'IT8Header', 34019: 'RasterPadding', 34020: 'BitsPerRunLength', 34021: 'BitsPerExtendedRunLength',
  34022: 'ColorTable', 34023: 'ImageColorIndicator', 34024: 'BackgroundColorIndicator', 34025: 'ImageColorValue',
  34026: 'BackgroundColorValue', 34027: 'PixelIntensityRange', 34028: 'TransparencyIndicator', 34029: 'ColorCharacterization',
  34030: 'HCUsage', 34031: 'TrapIndicator', 34032: 'CMYKEquivalent', 34377: 'PhotoshopSettings', 34665: 'ExifOffset',
  34675: 'ICCProfile', 34732: 'ImageLayer', 34750: 'JPEGTables2', 34850: 'ExposureProgram', 34852: 'SpectralSensitivity',
  34853: 'GPSInfo', 34855: 'ISO', 34856: 'OECF', 34857: 'Interlace', 34858: 'TimeZoneOffset', 34859: 'SelfTimerMode',
  36864: 'ExifVersion', 36867: 'DateTimeOriginal', 36868: 'CreateDate', 36880: 'OffsetTime', 36881: 'OffsetTimeOriginal',
  36882: 'OffsetTimeDigitized', 37121: 'ComponentsConfiguration', 37122: 'CompressedBitsPerPixel', 37377: 'ShutterSpeedValue',
  37378: 'ApertureValue', 37379: 'BrightnessValue', 37380: 'ExposureCompensation', 37381: 'MaxApertureValue',
  37382: 'SubjectDistance', 37383: 'MeteringMode', 37384: 'LightSource', 37385: 'Flash', 37386: 'FocalLength',
  37387: 'FlashEnergy', 37388: 'SpatialFrequencyResponse', 37389: 'Noise', 37390: 'FocalPlaneXResolution',
  37391: 'FocalPlaneYResolution', 37392: 'FocalPlaneResolutionUnit', 37393: 'ImageNumber', 37394: 'SecurityClassification',
  37395: 'ImageHistory', 37396: 'SubjectLocation', 37397: 'ExposureIndex', 37398: 'TIFF-EPStandardID', 37399: 'SensingMethod',
  37500: 'MakerNote', 37510: 'UserComment', 37520: 'SubSecTime', 37521: 'SubSecTimeOriginal', 37522: 'SubSecTimeDigitized',
  37888: 'Temperature', 37889: 'Humidity', 37890: 'Pressure', 37891: 'WaterDepth', 37892: 'Acceleration',
  37893: 'CameraElevationAngle', 40091: 'XPTitle', 40092: 'XPComment', 40093: 'XPAuthor', 40094: 'XPKeywords',
  40095: 'XPSubject', 40960: 'FlashpixVersion', 40961: 'ColorSpace', 40962: 'ExifImageWidth', 40963: 'ExifImageHeight',
  40964: 'RelatedSoundFile', 40965: 'InteropOffset', 41483: 'FlashEnergy2', 41484: 'SpatialFrequencyResponse2',
  41486: 'FocalPlaneXResolution2', 41487: 'FocalPlaneYResolution2', 41488: 'FocalPlaneResolutionUnit2',
  41492: 'SubjectLocation2', 41493: 'ExposureIndex2', 41495: 'SensingMethod2', 41728: 'FileSource', 41729: 'SceneType',
  41730: 'CFAPattern2', 41985: 'CustomRendered', 41986: 'ExposureMode', 41987: 'WhiteBalance', 41988: 'DigitalZoomRatio',
  41989: 'FocalLengthIn35mmFormat', 41990: 'SceneCaptureType', 41991: 'GainControl', 41992: 'Contrast',
  41993: 'Saturation', 41994: 'Sharpness', 41995: 'DeviceSettingDescription', 41996: 'SubjectDistanceRange',
  42016: 'ImageUniqueID', 42032: 'CameraOwnerName', 42033: 'BodySerialNumber', 42034: 'LensSpecification',
  42035: 'LensMake', 42036: 'LensModel', 42037: 'LensSerialNumber', 42240: 'Gamma', 44992: 'PrintImageMatching',
  48129: 'PixelFormat', 48130: 'Transformation', 48131: 'Uncompressed', 48132: 'ImageType', 48133: 'ImageWidth2',
  48134: 'ImageHeight2', 48135: 'WidthResolution', 48136: 'HeightResolution', 48137: 'ImageOffset', 48138: 'ImageByteCount',
  48139: 'AlphaOffset', 48140: 'AlphaByteCount', 48141: 'ImageDataDiscard', 48142: 'AlphaDataDiscard',
  50215: 'OceScanjobDesc', 50216: 'OceApplicationSelector', 50217: 'OceIDNumber', 50218: 'OceImageLogic',
  50341: 'PrintIM', 50706: 'DNGVersion', 50707: 'DNGBackwardVersion', 50708: 'UniqueCameraModel', 50709: 'LocalizedCameraModel',
  50710: 'CFAPlaneColor', 50711: 'CFALayout', 50712: 'LinearizationTable', 50713: 'BlackLevelRepeatDim', 50714: 'BlackLevel',
  50715: 'BlackLevelDeltaH', 50716: 'BlackLevelDeltaV', 50717: 'WhiteLevel', 50718: 'DefaultScale', 50719: 'DefaultCropOrigin',
  50720: 'DefaultCropSize', 50721: 'ColorMatrix1', 50722: 'ColorMatrix2', 50723: 'CameraCalibration1', 50724: 'CameraCalibration2',
  50725: 'ReductionMatrix1', 50726: 'ReductionMatrix2', 50727: 'AnalogBalance', 50728: 'AsShotNeutral', 50729: 'AsShotWhiteXY',
  50730: 'BaselineExposure', 50731: 'BaselineNoise', 50732: 'BaselineSharpness', 50733: 'BayerGreenSplit',
  50734: 'LinearResponseLimit', 50735: 'CameraSerialNumber', 50736: 'LensInfo', 50737: 'ChromaBlurRadius',
  50738: 'AntiAliasStrength', 50739: 'ShadowScale', 50740: 'DNGPrivateData', 50741: 'MakerNoteSafety',
  50778: 'CalibrationIlluminant1', 50779: 'CalibrationIlluminant2', 50780: 'BestQualityScale', 50781: 'RawDataUniqueID',
  50827: 'OriginalRawFileName', 50828: 'OriginalRawFileData', 50829: 'ActiveArea', 50830: 'MaskedAreas',
  50831: 'AsShotICCProfile', 50832: 'AsShotPreProfileMatrix', 50833: 'CurrentICCProfile', 50834: 'CurrentPreProfileMatrix',
  50879: 'ColorimetricReference', 50931: 'CameraCalibrationSignature', 50932: 'ProfileCalibrationSignature',
  50933: 'ExtraCameraProfiles', 50934: 'AsShotProfileName', 50935: 'NoiseReductionApplied', 50936: 'ProfileName',
  50937: 'ProfileHueSatMapDims', 50938: 'ProfileHueSatMapData1', 50939: 'ProfileHueSatMapData2', 50940: 'ProfileToneCurve',
  50941: 'ProfileEmbedPolicy', 50942: 'ProfileCopyright', 50964: 'ForwardMatrix1', 50965: 'ForwardMatrix2',
  50966: 'PreviewApplicationName', 50967: 'PreviewApplicationVersion', 50968: 'PreviewSettingsName', 50969: 'PreviewSettingsDigest',
  50970: 'PreviewColorSpace', 50971: 'PreviewDateTime', 50972: 'RawImageDigest', 50973: 'OriginalRawFileDigest',
  50974: 'SubTileBlockSize', 50975: 'RowInterleaveFactor', 50981: 'ProfileLookTableDims', 50982: 'ProfileLookTableData',
  51008: 'OpcodeList1', 51009: 'OpcodeList2', 51010: 'OpcodeList3', 51041: 'NoiseProfile', 51089: 'OriginalDefaultFinalSize',
  51090: 'OriginalBestQualityFinalSize', 51091: 'OriginalDefaultCropSize', 51105: 'ProfileHueSatMapEncoding',
  51106: 'ProfileLookTableEncoding', 51107: 'BaselineExposureOffset', 51108: 'DefaultBlackRender', 51109: 'NewRawImageDigest',
  51110: 'RawToPreviewGain', 51111: 'CacheVersion', 51112: 'DefaultUserCrop', 51125: 'DepthFormat', 51126: 'DepthNear',
  51127: 'DepthFar', 51128: 'DepthUnits', 51129: 'DepthMeasureType', 51130: 'EnhanceParams', 52525: 'ProfileGainTableMap',
  52526: 'SemanticName', 52527: 'SemanticInstanceID', 52528: 'CalibrationIlluminant3', 52529: 'CameraCalibration3',
  52530: 'ColorMatrix3', 52531: 'ForwardMatrix3', 52532: 'IlluminantData1', 52533: 'IlluminantData2', 52534: 'IlluminantData3',
  52535: 'ReductionMatrix3', 52536: 'RGBTables', 65000: 'KodakIFD', 65111: 'JPLIFD',
};
const GPS_TAGS: Record<number, string> = {
  0: 'GPSVersionID', 1: 'GPSLatitudeRef', 2: 'GPSLatitude', 3: 'GPSLongitudeRef', 4: 'GPSLongitude',
  5: 'GPSAltitudeRef', 6: 'GPSAltitude', 7: 'GPSTimeStamp', 8: 'GPSSatellites', 9: 'GPSStatus',
  10: 'GPSMeasureMode', 11: 'GPSDOP', 12: 'GPSSpeedRef', 13: 'GPSSpeed', 14: 'GPSTrackRef', 15: 'GPSTrack',
  16: 'GPSImgDirectionRef', 17: 'GPSImgDirection', 18: 'GPSMapDatum', 19: 'GPSDestLatitudeRef', 20: 'GPSDestLatitude',
  21: 'GPSDestLongitudeRef', 22: 'GPSDestLongitude', 23: 'GPSDestBearingRef', 24: 'GPSDestBearing',
  25: 'GPSDestDistanceRef', 26: 'GPSDestDistance', 27: 'GPSProcessingMethod', 28: 'GPSAreaInformation',
  29: 'GPSDateStamp', 30: 'GPSDifferential', 31: 'GPSHPositioningError',
};
const INTEROP_TAGS: Record<number, string> = { 1: 'InteropIndex', 2: 'InteropVersion', 4097: 'RelatedImageWidth', 4098: 'RelatedImageHeight' };

const ENUMS: Record<string, Record<number, string>> = {
  Orientation: { 1: 'Horizontal (normal)', 2: 'Mirror horizontal', 3: 'Rotate 180', 4: 'Mirror vertical', 5: 'Mirror horizontal and rotate 270 CW', 6: 'Rotate 90 CW', 7: 'Mirror horizontal and rotate 90 CW', 8: 'Rotate 270 CW' },
  Compression: { 1: 'Uncompressed', 2: 'CCITT 1D', 3: 'T4/Group 3 Fax', 4: 'T6/Group 4 Fax', 5: 'LZW', 6: 'JPEG (old-style)', 7: 'JPEG', 8: 'Deflate', 9: 'JBIG B&W', 10: 'JBIG Color', 32766: 'NeXT', 32771: 'CCIRLEW', 32773: 'PackBits', 32809: 'ThunderScan', 32895: 'IT8CTPAD', 32896: 'IT8LW', 32897: 'IT8MP', 32898: 'IT8BL', 32908: 'PixarFilm', 32909: 'PixarLog', 32946: 'Deflate', 32947: 'DCS', 34661: 'JBIG', 34676: 'SGILog', 34677: 'SGILog24', 34712: 'JPEG 2000', 34713: 'Nikon NEF Compressed', 34715: 'JBIG2', 34718: 'Microsoft Document Imaging (MDI) Binary Level Codec', 34719: 'Microsoft Document Imaging (MDI) Progressive Transform Codec', 34720: 'Microsoft Document Imaging (MDI) Vector', 34887: 'ESRI Lerc', 34888: 'Lossy JPEG', 34892: 'Lossy JPEG', 34925: 'LZMA', 34926: 'Zstd', 34927: 'WebP', 34933: 'PNG', 34934: 'JPEG XR', 65000: 'Kodak DCR Compressed', 65535: 'Pentax PEF Compressed' },
  PhotometricInterpretation: { 0: 'WhiteIsZero', 1: 'BlackIsZero', 2: 'RGB', 3: 'RGB Palette', 4: 'Transparency Mask', 5: 'CMYK', 6: 'YCbCr', 8: 'CIELab', 9: 'ICCLab', 10: 'ITULab', 32803: 'Color Filter Array', 32844: 'Pixar LogL', 32845: 'Pixar LogLuv', 34892: 'Linear Raw' },
  ResolutionUnit: { 1: 'None', 2: 'inches', 3: 'cm' },
  PlanarConfiguration: { 1: 'Chunky', 2: 'Planar' },
  YCbCrPositioning: { 1: 'Centered', 2: 'Co-sited' },
  ColorSpace: { 1: 'sRGB', 2: 'Adobe RGB', 65535: 'Uncalibrated' },
  ExposureProgram: { 0: 'Not Defined', 1: 'Manual', 2: 'Program AE', 3: 'Aperture-priority AE', 4: 'Shutter speed priority AE', 5: 'Creative (Slow speed)', 6: 'Action (High speed)', 7: 'Portrait', 8: 'Landscape', 9: 'Bulb' },
  MeteringMode: { 0: 'Unknown', 1: 'Average', 2: 'Center-weighted average', 3: 'Spot', 4: 'Multi-spot', 5: 'Multi-segment', 6: 'Partial', 255: 'Other' },
  LightSource: { 0: 'Unknown', 1: 'Daylight', 2: 'Fluorescent', 3: 'Tungsten (Incandescent)', 4: 'Flash', 9: 'Fine Weather', 10: 'Cloudy', 11: 'Shade', 12: 'Daylight Fluorescent', 13: 'Day White Fluorescent', 14: 'Cool White Fluorescent', 15: 'White Fluorescent', 17: 'Standard Light A', 18: 'Standard Light B', 19: 'Standard Light C', 20: 'D55', 21: 'D65', 22: 'D75', 23: 'D50', 24: 'ISO Studio Tungsten', 255: 'Other' },
  SensingMethod: { 1: 'Not defined', 2: 'One-chip color area', 3: 'Two-chip color area', 4: 'Three-chip color area', 5: 'Color sequential area', 7: 'Trilinear', 8: 'Color sequential linear' },
  FileSource: { 3: 'Digital Camera' },
  SceneType: { 1: 'Directly photographed' },
  CustomRendered: { 0: 'Normal', 1: 'Custom' },
  ExposureMode: { 0: 'Auto', 1: 'Manual', 2: 'Auto bracket' },
  WhiteBalance: { 0: 'Auto', 1: 'Manual' },
  SceneCaptureType: { 0: 'Standard', 1: 'Landscape', 2: 'Portrait', 3: 'Night', 4: 'Other' },
  GainControl: { 0: 'None', 1: 'Low gain up', 2: 'High gain up', 3: 'Low gain down', 4: 'High gain down' },
  Contrast: { 0: 'Normal', 1: 'Low', 2: 'High' },
  Saturation: { 0: 'Normal', 1: 'Low', 2: 'High' },
  Sharpness: { 0: 'Normal', 1: 'Soft', 2: 'Hard' },
  SubjectDistanceRange: { 0: 'Unknown', 1: 'Macro', 2: 'Close', 3: 'Distant' },
  GPSAltitudeRef: { 0: 'Above Sea Level', 1: 'Below Sea Level' },
  GPSStatus: { 65: 'Measurement Active', 86: 'Measurement Void' },
  GPSDifferential: { 0: 'No Correction', 1: 'Differential Corrected' },
  Predictor: { 1: 'None', 2: 'Horizontal differencing', 3: 'Floating point' },
  SampleFormat: { 1: 'Unsigned', 2: 'Signed', 3: 'Float', 4: 'Undefined', 5: 'Complex int', 6: 'Complex float' },
  ExtraSamples: { 0: 'Unspecified', 1: 'Associated Alpha', 2: 'Unassociated Alpha' },
  InkSet: { 1: 'CMYK', 2: 'Not CMYK' },
  NewSubfileType: { 0: 'Full-resolution image', 1: 'Reduced-resolution image', 2: 'Single page of multi-page image', 3: 'Single page of multi-page reduced-resolution image', 4: 'Transparency mask', 5: 'Transparency mask of reduced-resolution image', 8: 'Depth map', 9: 'Depth map of reduced-resolution image', 16: 'Enhanced image data' },
};

interface TiffEntry { tag: number; type: number; count: number; valueOff: number; data: Uint8Array }
interface TiffInfo {
  little: boolean; big: boolean;
  orientation?: number;
  gps?: { lat: number; lon: number };
  thumbBytes: number;
  makerNoteBytes: number;
}

function readNums(b: Uint8Array, e: TiffEntry, little: boolean): number[] {
  const out: number[] = [];
  const dv = new DataView(e.data.buffer, e.data.byteOffset, e.data.byteLength);
  const n = Math.min(e.count, 64);
  for (let i = 0; i < n; i++) {
    switch (e.type) {
      case 1: case 6: case 7: out.push(e.type === 6 ? dv.getInt8(i) : e.data[i]); break;
      case 3: out.push(dv.getUint16(i * 2, little)); break;
      case 8: out.push(dv.getInt16(i * 2, little)); break;
      case 4: case 13: out.push(dv.getUint32(i * 4, little)); break;
      case 9: out.push(dv.getInt32(i * 4, little)); break;
      case 5: { const d = dv.getUint32(i * 8 + 4, little); out.push(d ? dv.getUint32(i * 8, little) / d : 0); break; }
      case 10: { const d = dv.getInt32(i * 8 + 4, little); out.push(d ? dv.getInt32(i * 8, little) / d : 0); break; }
      case 11: out.push(dv.getFloat32(i * 4, little)); break;
      case 12: out.push(dv.getFloat64(i * 8, little)); break;
      case 16: case 18: out.push(Number(dv.getBigUint64(i * 8, little))); break;
      case 17: out.push(Number(dv.getBigInt64(i * 8, little))); break;
      default: out.push(0);
    }
  }
  return out;
}

const fmtNum = (v: number) => {
  if (!Number.isFinite(v)) return String(v);
  if (Number.isInteger(v)) return String(v);
  return String(Math.round(v * 10000) / 10000);
};

function formatTiffValue(name: string, e: TiffEntry, little: boolean): string {
  if (e.type === 2) return cleanText(td.decode(e.data));
  if (name === 'XPComment' || name === 'XPTitle' || name === 'XPAuthor' || name === 'XPKeywords' || name === 'XPSubject') {
    return cleanText(new TextDecoder('utf-16le').decode(e.data));
  }
  if (e.type === 7) {
    // UNDEFINED: versions and components are ASCII-ish, the rest is binary.
    if (['ExifVersion', 'FlashpixVersion', 'InteropVersion', 'GPSVersionID'].includes(name)) {
      return ascii(e.data, 0, Math.min(4, e.data.length)).split('').join('.').replace(/^0\./, '').replace(/\.0$/, '') || ascii(e.data, 0, e.data.length);
    }
    if (name === 'ComponentsConfiguration') {
      const map: Record<number, string> = { 0: '-', 1: 'Y', 2: 'Cb', 3: 'Cr', 4: 'R', 5: 'G', 6: 'B' };
      return [...e.data.slice(0, 4)].map((c) => map[c] || c).join(' ');
    }
    if (name === 'UserComment') {
      const head = ascii(e.data, 0, 8);
      if (head.startsWith('UNICODE')) return cleanText(new TextDecoder('utf-16be').decode(e.data.subarray(8)));
      if (head.startsWith('ASCII') || head.startsWith('JIS')) return cleanText(td.decode(e.data.subarray(8)));
      return cleanText(td.decode(e.data));
    }
    if (name === 'MakerNote') return `(${e.data.length.toLocaleString()} bytes of maker-specific data)`;
    return `(${e.data.length.toLocaleString()} bytes)`;
  }
  const nums = readNums(new Uint8Array(), e, little);
  if (name === 'ExposureTime' && nums[0] > 0 && nums[0] < 1) return `1/${Math.round(1 / nums[0])}`;
  if (name === 'FNumber' || name === 'MaxApertureValue') return `f/${fmtNum(nums[0])}`;
  if (name === 'Flash') {
    const v = nums[0];
    const fired = v & 1 ? 'Fired' : 'No flash';
    const mode = ['', 'Compulsory flash firing', 'Compulsory flash suppression', 'Auto mode'][(v >> 3) & 3];
    const fn = v & 0x20 ? ', No flash function' : '';
    const redeye = v & 0x40 ? ', Red-eye reduction' : '';
    return `${fired}${mode ? ', ' + mode : ''}${fn}${redeye}`;
  }
  const enumMap = ENUMS[name];
  if (enumMap && nums.length === 1 && enumMap[nums[0]] !== undefined) return enumMap[nums[0]];
  if (name === 'GPSVersionID') return nums.join('.');
  const shown = nums.slice(0, 12).map(fmtNum).join(' ');
  return e.count > 12 ? `${shown} … (${e.count} values)` : shown;
}

// Parse a TIFF block at base. Pushes tags; returns info. Depth-guarded.
async function parseTiff(b: Uint8Array, base: number, tags: MetaTag[], groupForIfd0 = 'EXIF', depth = 0): Promise<TiffInfo> {
  const info: TiffInfo = { little: true, big: false, thumbBytes: 0, makerNoteBytes: 0 };
  if (base + 8 > b.length) return info;
  const order = ascii(b, base, 2);
  if (order !== 'II' && order !== 'MM') return info;
  const little = order === 'II';
  info.little = little;
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const magic = dv.getUint16(base + 2, little);
  if (magic !== 42 && magic !== 43) return info;
  info.big = magic === 43;
  const readOff = (o: number) => info.big ? Number(dv.getBigUint64(o, little)) : dv.getUint32(o, little);
  let ifdOff = info.big ? Number(dv.getBigUint64(base + 8, little)) : dv.getUint32(base + 4, little);
  let ifdIndex = 0;
  const seen = new Set<number>();
  while (ifdOff > 0 && base + ifdOff < b.length && ifdIndex < 8 && !seen.has(ifdOff)) {
    seen.add(ifdOff);
    const group = ifdIndex === 0 ? groupForIfd0 : 'Thumbnail';
    const res = await parseIfd(b, base, ifdOff, little, info.big, group, tags, info, depth);
    ifdOff = res.next;
    ifdIndex++;
  }
  return info;
}

async function parseIfd(
  b: Uint8Array, base: number, ifdOff: number, little: boolean, big: boolean,
  group: string, tags: MetaTag[], info: TiffInfo, depth: number,
): Promise<{ next: number; entries: TiffEntry[] }> {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const at = base + ifdOff;
  if (at + (big ? 8 : 2) > b.length) return { next: 0, entries: [] };
  const count = big ? Number(dv.getBigUint64(at, little)) : dv.getUint16(at, little);
  const entrySize = big ? 20 : 12;
  const entriesStart = at + (big ? 8 : 2);
  const entries: TiffEntry[] = [];
  const gpsVals: Record<string, any> = {};
  for (let i = 0; i < Math.min(count, 512); i++) {
    const eo = entriesStart + i * entrySize;
    if (eo + entrySize > b.length) break;
    const tag = dv.getUint16(eo, little);
    const type = dv.getUint16(eo + 2, little);
    const cnt = big ? Number(dv.getBigUint64(eo + 4, little)) : dv.getUint32(eo + 4, little);
    const size = (TYPE_SIZES[type] || 1) * cnt;
    const inlineMax = big ? 8 : 4;
    const valueFieldOff = eo + (big ? 12 : 8);
    let dataOff: number;
    if (size <= inlineMax) dataOff = valueFieldOff;
    else dataOff = base + (big ? Number(dv.getBigUint64(valueFieldOff, little)) : dv.getUint32(valueFieldOff, little));
    if (dataOff < 0 || dataOff > b.length) continue;
    const data = b.subarray(dataOff, Math.min(b.length, dataOff + size));
    const entry: TiffEntry = { tag, type, count: cnt, valueOff: dataOff, data };
    entries.push(entry);
    const nameTable = group === 'GPS' ? GPS_TAGS : group === 'Interop' ? INTEROP_TAGS : TIFF_TAGS;
    const name = nameTable[tag] || `Tag 0x${tag.toString(16).toUpperCase().padStart(4, '0')}`;
    // Pointer tags recurse instead of printing raw offsets.
    if (depth < 4 && (tag === 34665 || tag === 34853 || tag === 40965) && group !== 'GPS') {
      const childOff = readNums(b, entry, little)[0];
      const childGroup = tag === 34853 ? 'GPS' : tag === 40965 ? 'Interop' : 'EXIF';
      if (childOff > 0) {
        const sub = await parseIfd(b, base, childOff, little, big, childGroup, tags, info, depth + 1);
        if (childGroup === 'GPS') collectGps(b, sub.entries, little, gpsVals, info);
      }
      continue;
    }
    if (depth < 4 && tag === 330) {
      for (const subOff of readNums(b, entry, little)) {
        if (subOff > 0) await parseIfd(b, base, subOff, little, big, 'SubIFD', tags, info, depth + 1);
      }
      continue;
    }
    if (tag === 700 && data.length) { await parseXmp(td.decode(data), tags); continue; }
    if (tag === 33723 && data.length) { parseIptc(data, tags); continue; }
    if (tag === 34675 && data.length) { parseIcc(data, tags); continue; }
    if (tag === 34377 && data.length) { parsePhotoshopIrb(data, tags); continue; }
    if (tag === 37500) info.makerNoteBytes += data.length;
    if (tag === 274 && group !== 'GPS') info.orientation = readNums(b, entry, little)[0];
    if (tag === 513) {
      const lenEntry = entries.find((x) => x.tag === 514);
      info.thumbBytes = lenEntry ? readNums(b, lenEntry, little)[0] : 0;
      tags.push({ group, name: 'ThumbnailImage', value: info.thumbBytes ? `JPEG thumbnail, ${info.thumbBytes.toLocaleString()} bytes` : 'present' });
      continue;
    }
    if (tag === 514 || tag === 273 || tag === 324 || tag === 288) continue; // raw data pointers
    const outGroup = (group === 'EXIF' || group === 'SubIFD' || group === 'Thumbnail') && (TIFF_STRUCTURAL.has(tag) || isDngStructural(tag)) ? 'File' : group;
    tags.push({ group: outGroup, name, value: formatTiffValue(name, entry, little) });
  }
  const nextOffPos = entriesStart + Math.min(count, 512) * entrySize;
  const next = nextOffPos + (big ? 8 : 4) <= b.length
    ? (big ? Number(dv.getBigUint64(nextOffPos, little)) : dv.getUint32(nextOffPos, little)) : 0;
  return { next, entries };
}

function collectGps(b: Uint8Array, entries: TiffEntry[], little: boolean, vals: Record<string, any>, info: TiffInfo) {
  for (const e of entries) {
    const name = GPS_TAGS[e.tag];
    if (!name) continue;
    if (e.type === 2) vals[name] = td.decode(e.data).replace(/\0/g, '').trim();
    else vals[name] = readNums(b, e, little);
  }
  const dms = (a?: number[]) => (a && a.length >= 3 ? a[0] + a[1] / 60 + a[2] / 3600 : undefined);
  let lat = dms(vals.GPSLatitude);
  let lon = dms(vals.GPSLongitude);
  if (lat !== undefined && vals.GPSLatitudeRef === 'S') lat = -lat;
  if (lon !== undefined && vals.GPSLongitudeRef === 'W') lon = -lon;
  if (lat !== undefined && lon !== undefined && (lat !== 0 || lon !== 0)) info.gps = { lat, lon };
}

// ---------------------------------------------------------------- IPTC / XMP / ICC / Photoshop
const IPTC_TAGS: Record<string, string> = {
  '2:0': 'RecordVersion', '2:3': 'ObjectTypeReference', '2:4': 'ObjectAttributeReference', '2:5': 'ObjectName',
  '2:7': 'EditStatus', '2:8': 'EditorialUpdate', '2:10': 'Urgency', '2:12': 'SubjectReference', '2:15': 'Category',
  '2:20': 'SupplementalCategories', '2:22': 'FixtureIdentifier', '2:25': 'Keywords', '2:26': 'ContentLocationCode',
  '2:27': 'ContentLocationName', '2:30': 'ReleaseDate', '2:35': 'ReleaseTime', '2:38': 'ExpirationDate',
  '2:40': 'SpecialInstructions', '2:42': 'ActionAdvised', '2:45': 'ReferenceService', '2:47': 'ReferenceDate',
  '2:50': 'ReferenceNumber', '2:55': 'DateCreated', '2:60': 'TimeCreated', '2:65': 'DigitalCreationDate',
  '2:70': 'DigitalCreationTime', '2:80': 'By-line', '2:85': 'By-lineTitle', '2:90': 'City', '2:92': 'Sub-location',
  '2:95': 'Province-State', '2:100': 'Country-PrimaryLocationCode', '2:101': 'Country-PrimaryLocationName',
  '2:103': 'OriginalTransmissionReference', '2:105': 'Headline', '2:110': 'Credit', '2:115': 'Source',
  '2:116': 'CopyrightNotice', '2:118': 'Contact', '2:120': 'Caption-Abstract', '2:121': 'LocalCaption',
  '2:122': 'Writer-Editor', '2:125': 'RasterizedCaption', '2:130': 'ImageType', '2:131': 'ImageOrientation',
  '2:135': 'LanguageIdentifier', '2:150': 'AudioType', '2:151': 'AudioSamplingRate', '2:152': 'AudioSamplingResolution',
  '2:153': 'AudioDuration', '2:154': 'AudioOutcue', '2:184': 'JobID', '2:185': 'MasterDocumentID',
  '2:186': 'ShortDocumentID', '2:187': 'UniqueDocumentID', '2:188': 'OwnerID', '2:200': 'ObjectPreviewFileFormat',
  '2:201': 'ObjectPreviewFileVersion', '2:202': 'ObjectPreviewData', '1:0': 'EnvelopeRecordVersion',
  '1:5': 'Destination', '1:20': 'FileFormat', '1:22': 'FileVersion', '1:30': 'ServiceIdentifier',
  '1:40': 'EnvelopeNumber', '1:50': 'ProductID', '1:60': 'EnvelopePriority', '1:70': 'DateSent',
  '1:80': 'TimeSent', '1:90': 'CodedCharacterSet', '1:100': 'UniqueObjectName', '1:120': 'ARMIdentifier', '1:122': 'ARMVersion',
};

function parseIptc(b: Uint8Array, tags: MetaTag[]) {
  let o = 0;
  let guard = 0;
  while (o + 5 <= b.length && guard++ < 1000) {
    if (b[o] !== 0x1c) { o++; continue; }
    const rec = b[o + 1], ds = b[o + 2];
    let len = u16be(b, o + 3);
    let hdr = 5;
    if (len & 0x8000) {
      const n = len & 0x7fff;
      len = 0;
      for (let i = 0; i < n && o + 5 + i < b.length; i++) len = len * 256 + b[o + 5 + i];
      hdr = 5 + n;
    }
    const data = b.subarray(o + hdr, Math.min(b.length, o + hdr + len));
    const key = `${rec}:${ds}`;
    const name = IPTC_TAGS[key] || `IPTC ${key}`;
    let value: string;
    if (key === '2:202') value = `(${data.length.toLocaleString()} bytes preview)`;
    else if (data.length && data.every((c) => c >= 9 && c < 127 || c >= 128)) value = cleanText(td.decode(data));
    else value = [...data.slice(0, 16)].join(' ');
    if (value) tags.push({ group: 'IPTC', name, value });
    o += hdr + len;
  }
}

async function parseXmp(xmlIn: string, tags: MetaTag[]) {
  const xml = xmlIn.length > 524288 ? xmlIn.slice(0, 524288) : xmlIn;
  const seen = new Set<string>();
  const push = (name: string, value: string) => {
    const v = cleanText(xmlUnescape(value));
    if (!v || v.length > 2000) return;
    const key = name + '=' + v;
    if (seen.has(key)) return;
    seen.add(key);
    tags.push({ group: 'XMP', name, value: v });
  };
  // Attributes: prefix:Name="value"
  const attrRe = /([A-Za-z][\w-]*):([A-Za-z][\w-]*)\s*=\s*"([^"]*)"/g;
  let m: RegExpExecArray | null;
  while ((m = attrRe.exec(xml))) {
    if (['rdf', 'xml', 'xmlns'].includes(m[1])) continue;
    push(`${m[1]}:${m[2]}`, m[3]);
  }
  // List-valued elements: <dc:title><rdf:Alt><rdf:li>..</rdf:li></rdf:Alt></dc:title>
  const listRe = /<([A-Za-z][\w-]*):([A-Za-z][\w-]*)[^>]*>\s*<rdf:(?:Alt|Seq|Bag)>([\s\S]*?)<\/rdf:(?:Alt|Seq|Bag)>/g;
  while ((m = listRe.exec(xml))) {
    if (['rdf', 'x'].includes(m[1])) continue;
    for (const li of m[3].matchAll(/<rdf:li[^>]*>([\s\S]*?)<\/rdf:li>/g)) push(`${m[1]}:${m[2]}`, li[1].trim());
  }
  // Simple elements with text content.
  const elRe = /<([A-Za-z][\w-]*):([A-Za-z][\w-]*)[^>]*>([^<]+)<\/\1:\2>/g;
  while ((m = elRe.exec(xml))) {
    if (['rdf', 'x'].includes(m[1])) continue;
    push(`${m[1]}:${m[2]}`, m[3].trim());
  }
}

function parseIcc(b: Uint8Array, tags: MetaTag[]) {
  if (b.length < 128) { tags.push({ group: 'ICC', name: 'ICCProfile', value: `${b.length} bytes` }); return; }
  const cls = ascii(b, 12, 4).trim();
  const space = ascii(b, 16, 4).trim();
  const pcs = ascii(b, 20, 4).trim();
  const creator = ascii(b, 4, 4).trim();
  tags.push({ group: 'ICC', name: 'ProfileClass', value: cls });
  tags.push({ group: 'ICC', name: 'ColorSpaceData', value: space });
  tags.push({ group: 'ICC', name: 'ProfileConnectionSpace', value: pcs });
  if (creator) tags.push({ group: 'ICC', name: 'ProfileCreator', value: creator });
  const year = u16be(b, 24), mo = u16be(b, 26), day = u16be(b, 28);
  if (year > 1900) tags.push({ group: 'ICC', name: 'ProfileDateTime', value: `${year}:${String(mo).padStart(2, '0')}:${String(day).padStart(2, '0')}` });
  // Tag table: 'desc' holds the profile description.
  if (b.length >= 132) {
    const n = u32be(b, 128);
    for (let i = 0; i < Math.min(n, 64); i++) {
      const o = 132 + i * 12;
      if (o + 12 > b.length) break;
      const sig = ascii(b, o, 4);
      const off = u32be(b, o + 4), size = u32be(b, o + 8);
      if (sig === 'desc' && off + 12 < b.length) {
        const type = ascii(b, off, 4);
        if (type === 'desc') {
          const len = u32be(b, off + 8);
          const s = cleanText(ascii(b, off + 12, Math.min(len, size - 12)));
          if (s) tags.push({ group: 'ICC', name: 'ProfileDescription', value: s });
        } else if (type === 'mluc' && off + 28 < b.length) {
          const recOff = u32be(b, off + 20), recLen = u32be(b, off + 16);
          const s = cleanText(new TextDecoder('utf-16be').decode(b.subarray(off + recOff, off + recOff + recLen)));
          if (s) tags.push({ group: 'ICC', name: 'ProfileDescription', value: s });
        }
      }
      if (sig === 'cprt' && off + 8 < b.length) {
        const s = cleanText(td.decode(b.subarray(off + 8, Math.min(b.length, off + size))));
        if (s) tags.push({ group: 'ICC', name: 'ProfileCopyright', value: s });
      }
    }
  }
  tags.push({ group: 'ICC', name: 'ProfileSize', value: `${b.length.toLocaleString()} bytes` });
}

const IRB_NAMES: Record<number, string> = {
  0x03e8: 'PS2ColorTable', 0x03e9: 'MacPrintInfo', 0x03eb: 'PS2IndexedColorTable', 0x03ed: 'ResolutionInfo',
  0x03ee: 'AlphaChannelNames', 0x03ef: 'DisplayInfo', 0x03f0: 'Caption', 0x03f1: 'BorderInfo',
  0x03f2: 'BackgroundColor', 0x03f3: 'PrintFlags', 0x03f4: 'GrayscaleHalftoningInfo', 0x03f5: 'ColorHalftoningInfo',
  0x03f6: 'DuotoneHalftoningInfo', 0x03f7: 'GrayscaleTransferFunction', 0x03f8: 'ColorTransferFunctions',
  0x03f9: 'DuotoneTransferFunctions', 0x03fa: 'DuotoneImageInfo', 0x03fb: 'EffectiveBW', 0x03fc: 'ObsoletePhotoshopTag1',
  0x03fd: 'ObsoletePhotoshopTag2', 0x03fe: 'ObsoletePhotoshopTag3', 0x03ff: 'LayerStateInfo', 0x0400: 'WorkingPath',
  0x0401: 'LayersGroupInfo', 0x0402: 'ObsoletePhotoshopTag4', 0x0403: 'ObsoletePhotoshopTag5', 0x0404: 'IPTC',
  0x0405: 'ImageModeForRaw', 0x0406: 'JPEGQuality', 0x0408: 'GridGuidesInfo', 0x0409: 'ThumbnailImage',
  0x040a: 'CopyrightFlag', 0x040b: 'URL', 0x040c: 'ThumbnailImage2', 0x040d: 'GlobalAngle', 0x040e: 'ColorSamplers',
  0x040f: 'ICCProfile', 0x0410: 'Watermark', 0x0411: 'ICCUntagged', 0x0412: 'EffectsVisible', 0x0413: 'SpotHalftone',
  0x0414: 'DocumentSpecificIDs', 0x0415: 'UnicodeAlphaNames', 0x0416: 'IndexedColorTableCount',
  0x0417: 'TransparentIndex', 0x0419: 'GlobalAltitude', 0x041a: 'Slices', 0x041b: 'WorkflowURL',
  0x041c: 'JumpToXPEP', 0x041d: 'AlphaIdentifiers', 0x041e: 'URLList', 0x0421: 'VersionInfo', 0x0422: 'EXIF',
  0x0423: 'EXIF2', 0x0424: 'XMP', 0x0425: 'CaptionDigest', 0x0426: 'PrintScale', 0x0428: 'PixelInfo',
  0x0429: 'LayerComps', 0x042a: 'AlternateDuotoneColors', 0x042b: 'AlternateSpotColors', 0x042d: 'LayerSelectionIDs',
  0x042e: 'HDRToningInfo', 0x042f: 'PrintInfo', 0x0430: 'LayerGroupsEnabled', 0x0431: 'ColorSamplers2',
  0x0432: 'MeasurementScale', 0x0433: 'TimelineInfo', 0x0434: 'SheetDisclosure', 0x0435: 'DisplayInfo2',
  0x0436: 'OnionSkins', 0x0438: 'CountInfo', 0x043a: 'PrintInfo2', 0x043b: 'PrintStyle', 0x043c: 'MacNSPrintInfo',
  0x043d: 'WindowsDEVMODE', 0x043e: 'AutoSaveFilePath', 0x043f: 'AutoSaveFormat', 0x0440: 'PathSelectionState',
  0x0bb7: 'NameOfClippingPath', 0x2710: 'PrintFlagsInfo',
};

function parsePhotoshopIrb(b: Uint8Array, tags: MetaTag[]) {
  let o = 0;
  if (strAt(b, 0, 'Photoshop 3.0')) o = 14;
  let guard = 0;
  while (o + 8 <= b.length && guard++ < 256) {
    if (!strAt(b, o, '8BIM') && !strAt(b, o, 'PHUT') && !strAt(b, o, 'AgHg')) break;
    const id = u16be(b, o + 4);
    let p = o + 6;
    const nameLen = b[p];
    p += 1 + nameLen;
    if ((1 + nameLen) % 2) p++;
    if (p + 4 > b.length) break;
    const size = u32be(b, p);
    p += 4;
    const data = b.subarray(p, Math.min(b.length, p + size));
    const name = IRB_NAMES[id] || `Photoshop IRB 0x${id.toString(16).toUpperCase()}`;
    if (id === 0x0404) parseIptc(data, tags);
    else if (id === 0x040f) parseIcc(data, tags);
    else if (id === 0x0424) void parseXmp(td.decode(data), tags);
    else if (id === 0x0409 || id === 0x040c) tags.push({ group: 'Photoshop', name, value: `thumbnail, ${size.toLocaleString()} bytes` });
    else if (id === 0x040a) tags.push({ group: 'Photoshop', name, value: data[0] ? 'True' : 'False' });
    else if (id === 0x040b || id === 0x041b) tags.push({ group: 'Photoshop', name, value: cleanText(td.decode(data)) });
    else tags.push({ group: 'Photoshop', name, value: `(${size.toLocaleString()} bytes)` });
    o = p + size + (size % 2);
  }
}

// ---------------------------------------------------------------- detection
export interface Detected { format: string; mime: string; ext: string }
const RAW_EXTS: Record<string, string> = {
  cr2: 'Canon CR2', cr3: 'Canon CR3', nef: 'Nikon NEF', nrw: 'Nikon NRW', arw: 'Sony ARW', srf: 'Sony SRF',
  sr2: 'Sony SR2', orf: 'Olympus ORF', rw2: 'Panasonic RW2', pef: 'Pentax PEF', raf: 'Fujifilm RAF',
  dng: 'Adobe DNG', erf: 'Epson ERF', kdc: 'Kodak KDC', dcr: 'Kodak DCR', mos: 'Leaf MOS', mrw: 'Minolta MRW',
  x3f: 'Sigma X3F', iiq: 'Phase One IIQ', '3fr': 'Hasselblad 3FR', fff: 'Hasselblad FFF', mef: 'Mamiya MEF',
};

export function detectFormat(b: Uint8Array, filename = ''): Detected {
  const ext = (filename.split('.').pop() || '').toLowerCase();
  if (startsWith(b, [0xff, 0xd8, 0xff])) return { format: 'JPEG', mime: 'image/jpeg', ext: 'jpg' };
  if (startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { format: 'PNG', mime: 'image/png', ext: 'png' };
  if (strAt(b, 0, 'GIF87a') || strAt(b, 0, 'GIF89a')) return { format: 'GIF', mime: 'image/gif', ext: 'gif' };
  if (strAt(b, 0, 'RIFF') && strAt(b, 8, 'WEBP')) return { format: 'WebP', mime: 'image/webp', ext: 'webp' };
  if (strAt(b, 0, '%PDF-')) return { format: 'PDF', mime: 'application/pdf', ext: 'pdf' };
  if (startsWith(b, [0x00, 0x00, 0x00, 0x0c, 0x6a, 0x50, 0x20, 0x20, 0x0d, 0x0a, 0x87, 0x0a]) || startsWith(b, [0xff, 0x0a]))
    return { format: 'JPEG XL', mime: 'image/jxl', ext: 'jxl' };
  if (b.length > 12 && strAt(b, 4, 'ftyp')) {
    const brand = ascii(b, 8, 4);
    if (['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'hevm', 'hevs', 'mif1', 'mif2', 'msf1', 'miaf'].includes(brand))
      return { format: brand.startsWith('m') ? 'HEIF' : 'HEIC', mime: 'image/heic', ext: ext || 'heic' };
    if (['avif', 'avis', 'avio'].includes(brand)) return { format: 'AVIF', mime: 'image/avif', ext: 'avif' };
    if (brand === 'crx ' || ext === 'cr3') return { format: 'Canon CR3', mime: 'image/x-canon-cr3', ext: 'cr3' };
    if (['mp4', 'mp42', 'isom', 'iso2', 'avc1', 'M4V ', 'qt  '].some((x) => brand.startsWith(x.trim())))
      return { format: 'MP4/MOV', mime: 'video/mp4', ext: ext || 'mp4' };
  }
  if (strAt(b, 0, '8BPS')) return { format: 'PSD', mime: 'image/vnd.adobe.photoshop', ext: 'psd' };
  if (strAt(b, 0, 'BM')) return { format: 'BMP', mime: 'image/bmp', ext: 'bmp' };
  if (startsWith(b, [0, 0, 1, 0]) || startsWith(b, [0, 0, 2, 0])) return { format: b[2] === 2 ? 'CUR' : 'ICO', mime: 'image/x-icon', ext: b[2] === 2 ? 'cur' : 'ico' };
  if (strAt(b, 0, 'qoif')) return { format: 'QOI', mime: 'image/qoi', ext: 'qoi' };
  if (startsWith(b, [0x76, 0x2f, 0x31, 0x01])) return { format: 'OpenEXR', mime: 'image/x-exr', ext: 'exr' };
  if (strAt(b, 0, 'DDS ')) return { format: 'DDS', mime: 'image/vnd.ms-dds', ext: 'dds' };
  if (strAt(b, 0, '#?RADIANCE') || strAt(b, 0, '#?RGBE')) return { format: 'Radiance HDR', mime: 'image/vnd.radiance', ext: 'hdr' };
  if (/^P[1-7][\s#]/.test(ascii(b, 0, 3))) return { format: 'Netpbm (PPM/PGM/PBM/PAM)', mime: 'image/x-portable-pixmap', ext: ext || 'ppm' };
  const head = td.decode(b.subarray(0, Math.min(1024, b.length))).trimStart();
  if (head.startsWith('<') && /<svg[\s>]/.test(head.slice(0, 1024))) return { format: 'SVG', mime: 'image/svg+xml', ext: 'svg' };
  if ((strAt(b, 0, 'II') && (u16le(b, 2) === 42 || u16le(b, 2) === 43)) || (strAt(b, 0, 'MM') && (u16be(b, 2) === 42 || u16be(b, 2) === 43))) {
    if (RAW_EXTS[ext]) return { format: RAW_EXTS[ext], mime: 'image/x-raw', ext };
    if (ext === 'dng') return { format: 'Adobe DNG', mime: 'image/x-adobe-dng', ext: 'dng' };
    return { format: 'TIFF', mime: 'image/tiff', ext: 'tif' };
  }
  if (strAt(b, 0, 'FUJIFILMCCD-RAW')) return { format: 'Fujifilm RAF', mime: 'image/x-fujifilm-raf', ext: 'raf' };
  if (ext === 'tga' || ext === 'icb' || ext === 'vda' || ext === 'vst') return { format: 'TGA', mime: 'image/x-tga', ext: 'tga' };
  if (ext === 'svg') return { format: 'SVG', mime: 'image/svg+xml', ext: 'svg' };
  return { format: 'Unknown', mime: 'application/octet-stream', ext: ext || 'bin' };
}

const isRawFormat = (f: string) => Object.values(RAW_EXTS).includes(f) && f !== 'Adobe DNG';

// Find the end of JPEG scan data starting at p (first byte after the SOS
// header). Returns the offset of the 0xFF that begins the next marker
// (EOI or a following segment), or b.length. Uses indexOf jumps instead
// of a per-byte loop so multi-MB phone photos scan instantly on mobile.
function scanJpegData(b: Uint8Array, p: number): number {
  while (p + 1 < b.length) {
    const i = b.indexOf(0xff, p);
    if (i < 0 || i + 1 >= b.length) return b.length;
    const next = b[i + 1];
    if (next !== 0x00 && !(next >= 0xd0 && next <= 0xd7) && next !== 0xff) return i;
    p = i + 2;
  }
  return b.length;
}

// ---------------------------------------------------------------- readers
async function readJpeg(b: Uint8Array, tags: MetaTag[], report: Partial<MetaReport>) {
  let o = 2;
  const iccParts: { seq: number; data: Uint8Array }[] = [];
  let xmpExt: Uint8Array[] = [];
  while (o + 4 <= b.length) {
    if (b[o] !== 0xff) break;
    let marker = b[o + 1];
    while (marker === 0xff && o + 2 < b.length) { o++; marker = b[o + 1]; }
    if (marker === 0xd9) { o += 2; break; }
    if (marker === 0xda) { // SOS: scan data follows; find EOI for trailing check
      const len = u16be(b, o + 2);
      const p = scanJpegData(b, o + 2 + len);
      if (p + 1 < b.length && b[p] === 0xff && b[p + 1] === 0xd9) {
        const trailing = b.length - (p + 2);
        if (trailing > 0) tags.push({ group: 'JPEG', name: 'TrailingData', value: `${trailing.toLocaleString()} bytes after end of image` });
      }
      break;
    }
    const len = u16be(b, o + 2);
    if (len < 2 || o + 2 + len > b.length + 2) break;
    const seg = b.subarray(o + 4, Math.min(b.length, o + 2 + len));
    const name = `APP${marker - 0xe0}`;
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      report.height = u16be(seg, 1); report.width = u16be(seg, 3);
      tags.push({ group: 'File', name: 'EncodingProcess', value: marker === 0xc2 ? 'Progressive DCT, Huffman' : marker === 0xc0 ? 'Baseline DCT, Huffman' : `SOF${marker - 0xc0}` });
      tags.push({ group: 'File', name: 'BitsPerSample', value: String(seg[0]) });
      tags.push({ group: 'File', name: 'ColorComponents', value: String(seg[5]) });
    } else if (marker === 0xe0 && strAt(seg, 0, 'JFIF\0')) {
      tags.push({ group: 'File', name: 'JFIFVersion', value: `${seg[5]}.${String(seg[6]).padStart(2, '0')}` });
      const units = ['None', 'inches', 'cm'][seg[7]] || String(seg[7]);
      tags.push({ group: 'File', name: 'JFIFResolutionUnit', value: units });
      tags.push({ group: 'File', name: 'JFIFXResolution', value: String(u16be(seg, 8)) });
      tags.push({ group: 'File', name: 'JFIFYResolution', value: String(u16be(seg, 10)) });
      if (seg[12] && seg[13]) tags.push({ group: 'JFIF', name: 'ThumbnailImage', value: `${seg[12]}x${seg[13]} JFIF thumbnail` });
    } else if (marker === 0xe0 && strAt(seg, 0, 'JFXX\0')) {
      tags.push({ group: 'JFIF', name: 'JFXXThumbnail', value: `${seg.length.toLocaleString()} bytes` });
    } else if (marker === 0xe1 && strAt(seg, 0, 'Exif\0\0')) {
      const info = await parseTiff(b, o + 4 + 6, tags);
      if (info.gps) report.gps = info.gps;
      if (info.orientation) report.orientation = info.orientation;
    } else if (marker === 0xe1 && strAt(seg, 0, 'http://ns.adobe.com/xap/1.0/\0')) {
      await parseXmp(td.decode(seg.subarray(29)), tags);
    } else if (marker === 0xe1 && strAt(seg, 0, 'http://ns.adobe.com/xmp/extension/\0')) {
      xmpExt.push(seg.subarray(35 + 32 + 4));
    } else if (marker === 0xe2 && strAt(seg, 0, 'ICC_PROFILE\0')) {
      iccParts.push({ seq: seg[12], data: seg.subarray(14) });
    } else if (marker === 0xe2 && strAt(seg, 0, 'MP Extension\0')) {
      tags.push({ group: 'MPF', name: 'MultiPictureFormat', value: `MP Extension segment, ${seg.length.toLocaleString()} bytes (may hold extra images/thumbnails)` });
      const info = await parseTiff(b, o + 4 + 13, tags, 'MPF');
      void info;
    } else if (marker === 0xeb && (strAt(seg, 0, 'JP') || seg.length > 2)) {
      tags.push({ group: 'C2PA', name: 'JUMBF', value: `Content credentials (C2PA/JUMBF), ${seg.length.toLocaleString()} bytes` });
    } else if (marker === 0xec && strAt(seg, 0, 'Ducky')) {
      tags.push({ group: 'JPEG', name: 'Ducky', value: `${seg.length} bytes (Save-for-Web settings)` });
    } else if (marker === 0xed && strAt(seg, 0, 'Photoshop 3.0')) {
      parsePhotoshopIrb(seg, tags);
    } else if (marker === 0xee && strAt(seg, 0, 'Adobe')) {
      tags.push({ group: 'JPEG', name: 'AdobeColorTransform', value: String(seg[11]) });
    } else if (marker === 0xfe) {
      tags.push({ group: 'JPEG', name: 'Comment', value: cleanText(td.decode(seg)) });
    } else if (marker >= 0xe0 && marker <= 0xef) {
      const sig = cleanText(ascii(seg, 0, Math.min(24, seg.length)).replace(/[^\x20-\x7e]/g, '·'));
      tags.push({ group: 'JPEG', name, value: `${seg.length.toLocaleString()} bytes${sig ? ` (${sig})` : ''}` });
    }
    o += 2 + len;
  }
  if (iccParts.length) {
    iccParts.sort((a, b2) => a.seq - b2.seq);
    parseIcc(concat(iccParts.map((p) => p.data)), tags);
  }
  if (xmpExt.length) await parseXmp(td.decode(concat(xmpExt)), tags);
}

const PNG_KEEP_STRUCTURAL = new Set(['IHDR', 'PLTE', 'tRNS', 'IDAT', 'IEND', 'acTL', 'fcTL', 'fdAT']);
async function readPng(b: Uint8Array, tags: MetaTag[], report: Partial<MetaReport>) {
  let o = 8;
  while (o + 12 <= b.length) {
    const len = u32be(b, o);
    const type = ascii(b, o + 4, 4);
    const data = b.subarray(o + 8, Math.min(b.length, o + 8 + len));
    if (type === 'IHDR') {
      report.width = u32be(data, 0); report.height = u32be(data, 4);
      tags.push({ group: 'File', name: 'BitDepth', value: String(data[8]) });
      tags.push({ group: 'File', name: 'ColorType', value: ['Grayscale', '', 'RGB', 'Palette', 'Grayscale+Alpha', '', 'RGB+Alpha'][data[9]] || String(data[9]) });
      tags.push({ group: 'File', name: 'Interlace', value: data[12] ? 'Adam7' : 'Noninterlaced' });
    } else if (type === 'tEXt' || type === 'zTXt' || type === 'iTXt') {
      const nul = data.indexOf(0);
      const key = nul > 0 ? ascii(data, 0, nul) : type;
      let value = '';
      if (type === 'tEXt') value = tdLatin.decode(data.subarray(nul + 1));
      else if (type === 'zTXt') { const inf = await inflate(data.subarray(nul + 2)); value = inf ? tdLatin.decode(inf) : '(compressed)'; }
      else {
        // iTXt: keyword\0 compressionFlag compressionMethod lang\0 translated\0 text
        let p = nul + 1;
        const comp = data[p]; p += 2;
        const langEnd = data.indexOf(0, p); p = langEnd + 1;
        const trEnd = data.indexOf(0, p); p = trEnd + 1;
        const raw = data.subarray(p);
        value = comp ? td.decode((await inflate(raw)) || new Uint8Array()) : td.decode(raw);
      }
      if (key === 'XML:com.adobe.xmp') await parseXmp(value, tags);
      else tags.push({ group: 'PNG', name: key, value: cleanText(value) });
    } else if (type === 'eXIf') {
      const info = await parseTiff(data, 0, tags);
      if (info.gps) report.gps = info.gps;
      if (info.orientation) report.orientation = info.orientation;
    } else if (type === 'iCCP') {
      const nul = data.indexOf(0);
      const profName = nul > 0 ? ascii(data, 0, nul) : '';
      const inf = await inflate(data.subarray(nul + 2));
      if (profName) tags.push({ group: 'ICC', name: 'ProfileName', value: profName });
      if (inf) parseIcc(inf, tags);
    } else if (type === 'tIME' && data.length >= 7) {
      tags.push({ group: 'PNG', name: 'ModifyDate', value: `${u16be(data, 0)}:${String(data[2]).padStart(2, '0')}:${String(data[3]).padStart(2, '0')} ${String(data[4]).padStart(2, '0')}:${String(data[5]).padStart(2, '0')}:${String(data[6]).padStart(2, '0')}` });
    } else if (type === 'pHYs' && data.length >= 9) {
      tags.push({ group: 'PNG', name: 'PixelsPerUnitX', value: String(u32be(data, 0)) });
      tags.push({ group: 'PNG', name: 'PixelsPerUnitY', value: String(u32be(data, 4)) });
      tags.push({ group: 'PNG', name: 'PixelUnits', value: data[8] ? 'meters' : 'unknown' });
    } else if (type === 'gAMA') tags.push({ group: 'PNG', name: 'Gamma', value: String(u32be(data, 0) / 100000) });
    else if (type === 'sRGB') tags.push({ group: 'PNG', name: 'RenderingIntent', value: ['Perceptual', 'Relative Colorimetric', 'Saturation', 'Absolute Colorimetric'][data[0]] || String(data[0]) });
    else if (type === 'cHRM') tags.push({ group: 'PNG', name: 'Chromaticities', value: 'present' });
    else if (type === 'sBIT') tags.push({ group: 'PNG', name: 'SignificantBits', value: [...data].join(' ') });
    else if (type === 'bKGD') tags.push({ group: 'PNG', name: 'BackgroundColor', value: [...data].join(' ') });
    else if (type === 'hIST') tags.push({ group: 'PNG', name: 'PaletteHistogram', value: `${len} bytes` });
    else if (type === 'sPLT') tags.push({ group: 'PNG', name: 'SuggestedPalette', value: ascii(data, 0, Math.max(0, data.indexOf(0))) });
    else if (type === 'oFFs') tags.push({ group: 'PNG', name: 'ImageOffset', value: `${u32be(data, 0)} ${u32be(data, 4)}` });
    else if (type === 'pCAL') tags.push({ group: 'PNG', name: 'Calibration', value: `${len} bytes` });
    else if (type === 'sCAL') tags.push({ group: 'PNG', name: 'PhysicalScale', value: cleanText(ascii(data, 0, len)) });
    else if (type === 'fRAc' || type === 'gIFg' || type === 'gIFt' || type === 'gIFx') tags.push({ group: 'PNG', name: type, value: `${len} bytes` });
    else if (type === 'caBX') tags.push({ group: 'C2PA', name: 'ContentCredentials', value: `C2PA manifest, ${len.toLocaleString()} bytes` });
    else if (!PNG_KEEP_STRUCTURAL.has(type)) tags.push({ group: 'PNG', name: type, value: `${len.toLocaleString()} bytes` });
    o += 12 + len;
    if (type === 'IEND') {
      if (o < b.length) tags.push({ group: 'PNG', name: 'TrailingData', value: `${(b.length - o).toLocaleString()} bytes after IEND` });
      break;
    }
  }
}

function gifSubBlocks(b: Uint8Array, o: number): { data: Uint8Array; end: number } {
  const parts: Uint8Array[] = [];
  while (o < b.length) {
    const n = b[o++];
    if (n === 0) break;
    parts.push(b.subarray(o, o + n));
    o += n;
  }
  return { data: concat(parts), end: o };
}

async function readGif(b: Uint8Array, tags: MetaTag[], report: Partial<MetaReport>) {
  report.width = u16le(b, 6); report.height = u16le(b, 8);
  tags.push({ group: 'File', name: 'GIFVersion', value: ascii(b, 3, 3) });
  let o = 13;
  if (b[10] & 0x80) o += 3 * (1 << ((b[10] & 7) + 1));
  let frames = 0;
  while (o < b.length) {
    const marker = b[o];
    if (marker === 0x3b) { o++; break; }
    if (marker === 0x21) {
      const label = b[o + 1];
      if (label === 0xfe) { const r = gifSubBlocks(b, o + 2); tags.push({ group: 'GIF', name: 'Comment', value: cleanText(td.decode(r.data)) }); o = r.end; }
      else if (label === 0x01) { const r = gifSubBlocks(b, o + 2); tags.push({ group: 'GIF', name: 'PlainText', value: cleanText(td.decode(r.data.subarray(12))) }); o = r.end; }
      else if (label === 0xff) {
        const appLen = b[o + 2];
        const app = ascii(b, o + 3, appLen);
        const r = gifSubBlocks(b, o + 3 + appLen);
        if (app.startsWith('XMP Data')) await parseXmp(td.decode(r.data), tags);
        else if (app.startsWith('ICCRGBG')) parseIcc(r.data, tags);
        else if (!app.startsWith('NETSCAPE')) tags.push({ group: 'GIF', name: 'ApplicationExtension', value: `${app.trim()} (${r.data.length} bytes)` });
        o = r.end;
      } else { const r = gifSubBlocks(b, o + 2); o = r.end; }
    } else if (marker === 0x2c) {
      frames++;
      let p = o + 10;
      if (b[o + 9] & 0x80) p += 3 * (1 << ((b[o + 9] & 7) + 1));
      p++; // LZW min code size
      o = gifSubBlocks(b, p).end;
    } else break;
  }
  tags.push({ group: 'File', name: 'FrameCount', value: String(frames) });
  if (o < b.length) tags.push({ group: 'GIF', name: 'TrailingData', value: `${(b.length - o).toLocaleString()} bytes after trailer` });
}

async function readWebp(b: Uint8Array, tags: MetaTag[], report: Partial<MetaReport>) {
  let o = 12;
  while (o + 8 <= b.length) {
    const type = ascii(b, o, 4);
    const len = u32le(b, o + 4);
    const data = b.subarray(o + 8, Math.min(b.length, o + 8 + len));
    if (type === 'VP8X' && data.length >= 10) {
      report.width = 1 + (data[4] | (data[5] << 8) | (data[6] << 16));
      report.height = 1 + (data[7] | (data[8] << 8) | (data[9] << 16));
      const flags = data[0];
      tags.push({ group: 'File', name: 'WebPFeatures', value: [flags & 0x20 ? 'ICC' : '', flags & 0x10 ? 'Alpha' : '', flags & 0x08 ? 'EXIF' : '', flags & 0x04 ? 'XMP' : '', flags & 0x02 ? 'Animation' : ''].filter(Boolean).join(', ') || 'none' });
    } else if (type === 'VP8 ' && data.length >= 10) {
      report.width = u16le(data, 6) & 0x3fff; report.height = u16le(data, 8) & 0x3fff;
    } else if (type === 'VP8L' && data.length >= 5) {
      const v = u32le(data, 1);
      report.width = (v & 0x3fff) + 1; report.height = ((v >> 14) & 0x3fff) + 1;
      tags.push({ group: 'File', name: 'Lossless', value: 'True' });
    } else if (type === 'EXIF') {
      const base = strAt(data, 0, 'Exif\0\0') ? 6 : 0;
      const info = await parseTiff(data, base, tags);
      if (info.gps) report.gps = info.gps;
      if (info.orientation) report.orientation = info.orientation;
    } else if (type === 'XMP ') await parseXmp(td.decode(data), tags);
    else if (type === 'ICCP') parseIcc(data, tags);
    else if (!['VP8 ', 'VP8L', 'VP8X', 'ALPH', 'ANIM', 'ANMF'].includes(type))
      tags.push({ group: 'WebP', name: type.trim(), value: `${len.toLocaleString()} bytes` });
    o += 8 + len + (len % 2);
  }
}

// ISOBMFF (HEIC/HEIF/AVIF/CR3/MP4): locate meta items via iloc.
interface Box { type: string; start: number; size: number; header: number }
function parseBoxes(b: Uint8Array, start: number, end: number): Box[] {
  const boxes: Box[] = [];
  let o = start;
  while (o + 8 <= end && o + 8 <= b.length) {
    let size = u32be(b, o);
    const type = ascii(b, o + 4, 4);
    let header = 8;
    if (size === 1) { size = Number(new DataView(b.buffer, b.byteOffset).getBigUint64(o + 8)); header = 16; }
    else if (size === 0) size = end - o;
    if (size < header || o + size > b.length + header) break;
    boxes.push({ type, start: o, size, header });
    o += size;
  }
  return boxes;
}

async function readIsobmff(b: Uint8Array, tags: MetaTag[], report: Partial<MetaReport>, format: string) {
  const top = parseBoxes(b, 0, b.length);
  const ftyp = top.find((x) => x.type === 'ftyp');
  if (ftyp) tags.push({ group: 'File', name: 'MajorBrand', value: ascii(b, ftyp.start + 8, 4) });
  for (const box of top) {
    if (box.type === 'uuid') {
      const uuid = [...b.subarray(box.start + 8, box.start + 24)].map((x) => x.toString(16).padStart(2, '0')).join('');
      const isC2pa = uuid === 'd8fec3d61b0a483c92975828c7ec4823' || uuid.startsWith('be7acfcb97a942e89c71999491e3afac');
      tags.push({ group: isC2pa ? 'C2PA' : 'HEIF', name: isC2pa ? 'ContentCredentials' : 'UUIDBox', value: `${box.size.toLocaleString()} bytes (${uuid})` });
    }
    if (box.type === 'udta') tags.push({ group: 'HEIF', name: 'UserData', value: `${box.size.toLocaleString()} bytes` });
  }
  const meta = top.find((x) => x.type === 'meta');
  if (!meta) { report.notes?.push('No meta box found.'); return; }
  const children = parseBoxes(b, meta.start + meta.header + 4, meta.start + meta.size);
  // iinf: item types
  const itemTypes = new Map<number, string>();
  const iinf = children.find((x) => x.type === 'iinf');
  if (iinf) {
    const version = b[iinf.start + iinf.header];
    const countSize = version === 0 ? 2 : 4;
    const entries = parseBoxes(b, iinf.start + iinf.header + 4 + countSize, iinf.start + iinf.size);
    for (const e of entries) {
      if (e.type !== 'infe') continue;
      const v = b[e.start + e.header];
      if (v >= 2) {
        const id = u16be(b, e.start + e.header + 4);
        const type = ascii(b, e.start + e.header + 8, 4);
        itemTypes.set(id, type);
        const nameOff = e.start + e.header + 12;
        const nameEnd = b.indexOf(0, nameOff);
        const itemName = nameEnd > nameOff ? ascii(b, nameOff, nameEnd - nameOff) : '';
        if (type === 'Exif' || type === 'mime') tags.push({ group: 'File', name: `Item ${id}`, value: `${type}${itemName ? ' — ' + itemName : ''}` });
      }
    }
  }
  // iloc: item extents
  const extents = new Map<number, { offset: number; length: number }[]>();
  const iloc = children.find((x) => x.type === 'iloc');
  if (iloc) {
    let p = iloc.start + iloc.header;
    const version = b[p]; p += 4;
    const offsetSize = b[p] >> 4, lengthSize = b[p] & 15; p++;
    const baseOffsetSize = b[p] >> 4, indexSize = version === 1 || version === 2 ? b[p] & 15 : 0; p++;
    const itemCount = version < 2 ? u16be(b, p) : u32be(b, p);
    p += version < 2 ? 2 : 4;
    const readInt = (size: number) => { let v = 0; for (let i = 0; i < size; i++) v = v * 256 + b[p++]; return v; };
    for (let i = 0; i < itemCount && p < iloc.start + iloc.size; i++) {
      const id = version < 2 ? u16be(b, p) : u32be(b, p);
      p += version < 2 ? 2 : 4;
      let construction = 0;
      if (version === 1 || version === 2) { construction = u16be(b, p); p += 2; }
      p += 2; // data_reference_index
      const baseOffset = readInt(baseOffsetSize);
      const extentCount = u16be(b, p); p += 2;
      const list: { offset: number; length: number }[] = [];
      for (let j = 0; j < extentCount; j++) {
        if ((version === 1 || version === 2) && indexSize) readInt(indexSize);
        const off = readInt(offsetSize);
        const len = readInt(lengthSize);
        if (construction === 0) list.push({ offset: baseOffset + off, length: len });
      }
      extents.set(id, list);
    }
  }
  for (const [id, type] of itemTypes) {
    const exts = extents.get(id);
    if (!exts?.length) continue;
    const data = concat(exts.map((e) => b.subarray(e.offset, Math.min(b.length, e.offset + e.length))));
    if (type === 'Exif' && data.length > 4) {
      const tiffOff = u32be(data, 0);
      const info = await parseTiff(data, 4 + tiffOff, tags);
      if (info.gps) report.gps = info.gps;
      if (info.orientation) report.orientation = info.orientation;
    } else if (type === 'mime') {
      const text = td.decode(data);
      if (text.includes('<x:xmpmeta') || text.includes('<rdf:RDF')) await parseXmp(text, tags);
      else if (cleanText(text)) tags.push({ group: 'HEIF', name: 'MIMEItem', value: cleanText(text.slice(0, 200)) });
    }
  }
  // iprp/ipco: ispe dimensions, colr ICC, irot orientation
  const iprp = children.find((x) => x.type === 'iprp');
  if (iprp) {
    const ipco = parseBoxes(b, iprp.start + iprp.header, iprp.start + iprp.size).find((x) => x.type === 'ipco');
    if (ipco) {
      for (const prop of parseBoxes(b, ipco.start + ipco.header, ipco.start + ipco.size)) {
        const d = prop.start + prop.header;
        if (prop.type === 'ispe') { report.width = u32be(b, d + 4); report.height = u32be(b, d + 8); }
        else if (prop.type === 'irot') {
          const angle = (b[d] & 3) * 90;
          tags.push({ group: 'HEIF', name: 'Rotation', value: `${angle}° CCW` });
          report.orientation = [1, 8, 3, 6][b[d] & 3];
        } else if (prop.type === 'colr') {
          const kind = ascii(b, d, 4);
          if (kind === 'prof' || kind === 'rICC') parseIcc(b.subarray(d + 4, prop.start + prop.size), tags);
          else tags.push({ group: 'HEIF', name: 'ColorProfile', value: `nclx primaries ${u16be(b, d + 4)}, transfer ${u16be(b, d + 6)}, matrix ${u16be(b, d + 8)}` });
        } else if (prop.type === 'pixi') tags.push({ group: 'File', name: 'BitsPerChannel', value: [...b.subarray(d + 5, prop.start + prop.size)].join(' ') });
      }
    }
  }
  void format;
}

async function readJxl(b: Uint8Array, tags: MetaTag[], report: Partial<MetaReport>) {
  if (startsWith(b, [0xff, 0x0a])) { report.notes?.push('Raw JPEG XL codestream — no container metadata.'); return; }
  for (const box of parseBoxes(b, 0, b.length)) {
    const data = b.subarray(box.start + box.header, box.start + box.size);
    if (box.type === 'Exif') {
      const tiffOff = data.length > 4 ? u32be(data, 0) : 0;
      const info = await parseTiff(data, 4 + tiffOff, tags);
      if (info.gps) report.gps = info.gps;
      if (info.orientation) report.orientation = info.orientation;
    } else if (box.type === 'xml ') await parseXmp(td.decode(data), tags);
    else if (box.type === 'jumb') tags.push({ group: 'C2PA', name: 'ContentCredentials', value: `JUMBF, ${box.size.toLocaleString()} bytes` });
    else if (box.type === 'jbrd') tags.push({ group: 'JPEG XL', name: 'JPEGReconstruction', value: `${box.size.toLocaleString()} bytes (holds original JPEG structure/metadata)` });
    else if (!['ftyp', 'jxll', 'jxlc', 'jxlp'].includes(box.type)) tags.push({ group: 'JPEG XL', name: box.type.trim(), value: `${box.size.toLocaleString()} bytes` });
  }
}

async function readSvg(b: Uint8Array, tags: MetaTag[], report: Partial<MetaReport>) {
  const text = td.decode(b);
  const svgTag = text.match(/<svg[^>]*>/)?.[0] || '';
  const w = svgTag.match(/\bwidth="([\d.]+)/)?.[1];
  const h = svgTag.match(/\bheight="([\d.]+)/)?.[1];
  if (w) report.width = Math.round(parseFloat(w));
  if (h) report.height = Math.round(parseFloat(h));
  const vb = svgTag.match(/viewBox="([^"]+)"/)?.[1];
  if (vb) tags.push({ group: 'File', name: 'ViewBox', value: vb });
  for (const m of text.matchAll(/<!--([\s\S]*?)-->/g)) tags.push({ group: 'SVG', name: 'Comment', value: cleanText(m[1]) });
  const title = text.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1];
  if (title) tags.push({ group: 'SVG', name: 'Title', value: cleanText(title) });
  const desc = text.match(/<desc[^>]*>([\s\S]*?)<\/desc>/)?.[1];
  if (desc) tags.push({ group: 'SVG', name: 'Description', value: cleanText(desc) });
  const meta = text.match(/<metadata[^>]*>([\s\S]*?)<\/metadata>/)?.[1];
  if (meta) {
    if (meta.includes('rdf:RDF') || meta.includes('xmp')) await parseXmp(meta, tags);
    tags.push({ group: 'SVG', name: 'MetadataElement', value: `${meta.length.toLocaleString()} chars` });
  }
  for (const m of text.matchAll(/\b(sodipodi|inkscape|dc|cc|rdf):([\w-]+)="([^"]*)"/g))
    tags.push({ group: 'SVG', name: `${m[1]}:${m[2]}`, value: cleanText(m[3]) });
}

async function readPsd(b: Uint8Array, tags: MetaTag[], report: Partial<MetaReport>) {
  report.height = u32be(b, 14); report.width = u32be(b, 18);
  tags.push({ group: 'File', name: 'Channels', value: String(u16be(b, 12)) });
  tags.push({ group: 'File', name: 'BitsPerChannel', value: String(u16be(b, 22)) });
  tags.push({ group: 'File', name: 'ColorMode', value: ['Bitmap', 'Grayscale', 'Indexed', 'RGB', 'CMYK', '', '', 'Multichannel', 'Duotone', 'Lab'][u16be(b, 24)] || String(u16be(b, 24)) });
  let o = 26;
  const colorModeLen = u32be(b, o); o += 4 + colorModeLen;
  const resLen = u32be(b, o); o += 4;
  if (resLen) parsePhotoshopIrb(b.subarray(o, o + resLen), tags);
}

async function readPdf(b: Uint8Array, tags: MetaTag[], report: Partial<MetaReport>) {
  tags.push({ group: 'File', name: 'PDFVersion', value: ascii(b, 5, 3) });
  const { PDFDocument, PDFName, PDFDict, PDFRawStream, decodePDFRawStream } = await import('pdf-lib');
  let doc: any;
  try { doc = await PDFDocument.load(b, { ignoreEncryption: true, updateMetadata: false }); }
  catch (e) { report.notes?.push(`Could not parse PDF structure: ${(e as Error).message}`); return; }
  report.width = undefined;
  tags.push({ group: 'File', name: 'PageCount', value: String(doc.getPageCount()) });
  const fields: [string, () => string | undefined][] = [
    ['Title', () => doc.getTitle()], ['Author', () => doc.getAuthor()], ['Subject', () => doc.getSubject()],
    ['Keywords', () => doc.getKeywords()], ['Creator', () => doc.getCreator()], ['Producer', () => doc.getProducer()],
    ['CreationDate', () => doc.getCreationDate()?.toISOString()], ['ModifyDate', () => doc.getModificationDate()?.toISOString()],
  ];
  for (const [name, get] of fields) {
    try { const v = get(); if (v) tags.push({ group: 'PDF', name, value: cleanText(v) }); } catch { /* ignore */ }
  }
  // Custom Info keys + XMP stream + attachments
  try {
    const infoRef = doc.context.trailerInfo.Info;
    const info = infoRef ? doc.context.lookup(infoRef) : null;
    if (info instanceof PDFDict) {
      for (const [k, v] of info.entries()) {
        const key = k.decodeText();
        if (fields.some(([n]) => n === key) || key === 'ModDate' || key === 'CreationDate') continue;
        tags.push({ group: 'PDF', name: key, value: cleanText(String(doc.context.lookup(v)?.decodeText?.() ?? v)) });
      }
    }
    const catalog = doc.catalog;
    const metaRef = catalog.get(PDFName.of('Metadata'));
    if (metaRef) {
      const stream = doc.context.lookup(metaRef);
      if (stream instanceof PDFRawStream) {
        try {
          const decoded = decodePDFRawStream(stream).decode();
          await parseXmp(td.decode(decoded), tags);
          tags.push({ group: 'PDF', name: 'XMPMetadataStream', value: `${decoded.length.toLocaleString()} bytes` });
        } catch { tags.push({ group: 'PDF', name: 'XMPMetadataStream', value: 'present' }); }
      }
    }
    const names = catalog.get(PDFName.of('Names'));
    if (names) {
      const namesDict = doc.context.lookup(names);
      if (namesDict instanceof PDFDict && namesDict.get(PDFName.of('EmbeddedFiles')))
        tags.push({ group: 'PDF', name: 'EmbeddedFiles', value: 'document has file attachments' });
    }
    if (catalog.get(PDFName.of('PieceInfo'))) tags.push({ group: 'PDF', name: 'PieceInfo', value: 'application-private data present' });
  } catch { /* best effort */ }
  if (doc.isEncrypted) report.notes?.push('PDF is encrypted — cleaning will decrypt it first (restrictions-only needs no password).');
}

export async function readMetadata(b: Uint8Array, filename = ''): Promise<MetaReport> {
  const det = detectFormat(b, filename);
  const tags: MetaTag[] = [{ group: 'File', name: 'FileType', value: det.format }, { group: 'File', name: 'FileSize', value: `${b.length.toLocaleString()} bytes` }];
  const report: Partial<MetaReport> = { notes: [] };
  try {
    switch (det.format) {
      case 'JPEG': await readJpeg(b, tags, report); break;
      case 'PNG': await readPng(b, tags, report); break;
      case 'GIF': await readGif(b, tags, report); break;
      case 'WebP': await readWebp(b, tags, report); break;
      case 'PDF': await readPdf(b, tags, report); break;
      case 'JPEG XL': await readJxl(b, tags, report); break;
      case 'HEIC': case 'HEIF': case 'AVIF': case 'Canon CR3': case 'MP4/MOV':
        await readIsobmff(b, tags, report, det.format); break;
      case 'SVG': await readSvg(b, tags, report); break;
      case 'PSD': await readPsd(b, tags, report); break;
      case 'BMP': {
        report.width = u32le(b, 18); report.height = Math.abs(u32le(b, 22) | 0);
        const dib = u32le(b, 14);
        tags.push({ group: 'File', name: 'DIBHeaderSize', value: String(dib) });
        if (dib >= 124) {
          const profOff = u32le(b, 14 + 112), profSize = u32le(b, 14 + 116);
          if (profSize) tags.push({ group: 'ICC', name: 'ICCProfile', value: `${profSize.toLocaleString()} bytes at offset ${profOff}` });
        }
        const dataOff = u32le(b, 10), imgSize = u32le(b, 34);
        if (imgSize && dataOff + imgSize < b.length)
          tags.push({ group: 'BMP', name: 'TrailingData', value: `${(b.length - dataOff - imgSize).toLocaleString()} bytes` });
        break;
      }
      case 'ICO': case 'CUR': {
        const n = u16le(b, 4);
        tags.push({ group: 'File', name: 'ImageCount', value: String(n) });
        for (let i = 0; i < n; i++) {
          const e = 6 + i * 16;
          tags.push({ group: 'File', name: `Image ${i + 1}`, value: `${b[e] || 256}x${b[e + 1] || 256}, ${u32le(b, e + 8).toLocaleString()} bytes` });
        }
        break;
      }
      case 'QOI':
        report.width = u32be(b, 4); report.height = u32be(b, 8);
        report.notes!.push('QOI has no metadata support — nothing to remove.');
        break;
      case 'OpenEXR': {
        let o = 8;
        while (o < b.length && b[o] !== 0) {
          const nameEnd = b.indexOf(0, o); const name = ascii(b, o, nameEnd - o);
          const typeEnd = b.indexOf(0, nameEnd + 1); const type = ascii(b, nameEnd + 1, typeEnd - nameEnd - 1);
          const size = u32le(b, typeEnd + 1);
          const valOff = typeEnd + 5;
          if (name === 'dataWindow' && size >= 16) {
            report.width = u32le(b, valOff + 8) - u32le(b, valOff) + 1;
            report.height = u32le(b, valOff + 12) - u32le(b, valOff + 4) + 1;
          } else if (type === 'string') tags.push({ group: 'EXR', name, value: cleanText(td.decode(b.subarray(valOff, valOff + size))) });
          else if (!['channels', 'compression', 'lineOrder', 'pixelAspectRatio', 'screenWindowCenter', 'screenWindowWidth', 'displayWindow', 'chunkCount'].includes(name))
            tags.push({ group: 'EXR', name, value: `${type}, ${size} bytes` });
          o = valOff + size;
        }
        break;
      }
      case 'DDS':
        report.height = u32le(b, 12); report.width = u32le(b, 16);
        tags.push({ group: 'File', name: 'FourCC', value: ascii(b, 84, 4) });
        break;
      case 'Radiance HDR': {
        const text = tdLatin.decode(b.subarray(0, Math.min(4096, b.length)));
        for (const line of text.split('\n')) {
          if (line.startsWith('#')) tags.push({ group: 'HDR', name: 'Comment', value: cleanText(line.slice(1)) });
          else if (/^[A-Z_]+=/.test(line)) { const [k, v] = line.split(/=(.*)/); tags.push({ group: 'HDR', name: k, value: cleanText(v || '') }); }
          else if (line.startsWith('-Y')) { const p = line.split(/\s+/); report.height = +p[1]; report.width = +p[3]; break; }
        }
        break;
      }
      case 'Netpbm (PPM/PGM/PBM/PAM)': {
        const text = tdLatin.decode(b.subarray(0, Math.min(8192, b.length)));
        for (const m of text.matchAll(/#[^\n]*/g)) tags.push({ group: 'Netpbm', name: 'Comment', value: cleanText(m[0].slice(1)) });
        const dims = text.replace(/#[^\n]*/g, '').match(/^P[1-7]\s+(\d+)\s+(\d+)/);
        if (dims) { report.width = +dims[1]; report.height = +dims[2]; }
        break;
      }
      case 'TGA': {
        report.width = u16le(b, 12); report.height = u16le(b, 14);
        const footerAt = b.length - 26;
        if (footerAt > 0 && strAt(b, footerAt + 8, 'TRUEVISION-XFILE')) {
          const extOff = u32le(b, footerAt);
          if (extOff && extOff + 495 <= b.length) {
            const author = cleanText(ascii(b, extOff + 2, 41));
            const comments = cleanText(ascii(b, extOff + 43, 324));
            const software = cleanText(ascii(b, extOff + 426, 41));
            if (author) tags.push({ group: 'TGA', name: 'Author', value: author });
            if (comments) tags.push({ group: 'TGA', name: 'Comments', value: comments });
            if (software) tags.push({ group: 'TGA', name: 'Software', value: software });
          }
        }
        break;
      }
      default: {
        // TIFF family + RAW
        if (det.format === 'TIFF' || det.format === 'Adobe DNG' || isRawFormat(det.format)) {
          const info = await parseTiff(b, 0, tags);
          if (info.gps) report.gps = info.gps;
          if (info.orientation) report.orientation = info.orientation;
          const w = tags.find((t) => t.name === 'ImageWidth');
          const h = tags.find((t) => t.name === 'ImageHeight');
          if (w) report.width = parseInt(w.value);
          if (h) report.height = parseInt(h.value);
          if (isRawFormat(det.format)) report.notes!.push('Camera RAW: metadata is overwritten in place when cleaning, so the raw structure stays valid.');
        } else {
          report.notes!.push('Unrecognized file type — metadata could not be read.');
        }
      }
    }
  } catch (e) {
    report.notes!.push(`Read error: ${(e as Error).message}`);
  }
  if (report.width && report.height) {
    tags.splice(2, 0, { group: 'File', name: 'ImageSize', value: `${report.width}x${report.height}` });
    const mp = report.width * report.height / 1e6;
    tags.splice(3, 0, { group: 'File', name: 'Megapixels', value: mp >= 10 ? mp.toFixed(1) : mp >= 1 ? mp.toFixed(2) : mp.toFixed(3) });
  }
  const metadataTags = tags.filter((t) => t.group !== 'File');
  return {
    format: det.format, mime: det.mime, ext: det.ext,
    width: report.width, height: report.height,
    tags, metadataCount: metadataTags.length,
    groups: [...new Set(metadataTags.map((t) => t.group))],
    gps: report.gps, orientation: report.orientation,
    notes: report.notes || [],
  };
}

// ---------------------------------------------------------------- TIFF rebuild
interface IfdEntryNode {
  tag: number; type: number; count: number; data: Uint8Array;
  child?: IfdNode; children?: IfdNode[]; blobs?: Uint8Array[];
}
interface IfdNode { entries: IfdEntryNode[]; next?: IfdNode }

const BLOB_PAIRS: Record<number, number> = { 273: 279, 324: 325, 288: 289, 513: 514 };

function parseIfdNode(b: Uint8Array, base: number, off: number, little: boolean, depth: number, seen: Set<number>): IfdNode | null {
  if (off <= 0 || base + off + 2 > b.length || seen.has(off) || depth > 5) return null;
  seen.add(off);
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const at = base + off;
  const count = dv.getUint16(at, little);
  const raw: TiffEntry[] = [];
  for (let i = 0; i < Math.min(count, 512); i++) {
    const eo = at + 2 + i * 12;
    if (eo + 12 > b.length) break;
    const tag = dv.getUint16(eo, little);
    const type = dv.getUint16(eo + 2, little);
    const cnt = dv.getUint32(eo + 4, little);
    const size = (TYPE_SIZES[type] || 1) * cnt;
    const dataOff = size <= 4 ? eo + 8 : base + dv.getUint32(eo + 8, little);
    if (dataOff < 0 || dataOff > b.length) continue;
    raw.push({ tag, type, count: cnt, valueOff: dataOff, data: b.slice(dataOff, Math.min(b.length, dataOff + size)) });
  }
  const byTag = new Map(raw.map((e) => [e.tag, e]));
  const entries: IfdEntryNode[] = [];
  for (const e of raw) {
    const node: IfdEntryNode = { tag: e.tag, type: e.type, count: e.count, data: e.data };
    if (e.tag === 34665 || e.tag === 34853 || e.tag === 40965) {
      const childOff = readNums(b, e, little)[0];
      const child = parseIfdNode(b, base, childOff, little, depth + 1, seen);
      if (child) { node.child = child; node.type = 4; node.count = 1; }
    } else if (e.tag === 330) {
      node.children = readNums(b, e, little)
        .map((o) => parseIfdNode(b, base, o, little, depth + 1, seen))
        .filter((x): x is IfdNode => !!x);
      node.type = 4; node.count = node.children.length;
    } else if (BLOB_PAIRS[e.tag] && byTag.has(BLOB_PAIRS[e.tag])) {
      const offsets = readNums(b, e, little);
      const lengths = readNums(b, byTag.get(BLOB_PAIRS[e.tag])!, little);
      node.blobs = offsets.map((o, i) => b.slice(base + o, Math.min(b.length, base + o + (lengths[i] || 0))));
      node.type = 4; node.count = node.blobs.length;
    }
    entries.push(node);
  }
  const nextPos = at + 2 + Math.min(count, 512) * 12;
  const nextOff = nextPos + 4 <= b.length ? dv.getUint32(nextPos, little) : 0;
  const node: IfdNode = { entries };
  if (nextOff > 0) {
    const next = parseIfdNode(b, base, nextOff, little, depth, seen);
    if (next) node.next = next;
  }
  return node;
}

function parseTiffNode(b: Uint8Array, base: number): { node: IfdNode; little: boolean } | null {
  const order = ascii(b, base, 2);
  if (order !== 'II' && order !== 'MM') return null;
  const little = order === 'II';
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (dv.getUint16(base + 2, little) !== 42) return null; // BigTIFF: in-place scrub instead
  const node = parseIfdNode(b, base, dv.getUint32(base + 4, little), little, 0, new Set());
  return node ? { node, little } : null;
}

const align2 = (n: number) => n + (n % 2);
function ifdNodeSize(node: IfdNode): number {
  let size = 2 + node.entries.length * 12 + 4;
  for (const e of node.entries) {
    if (e.child) size += align2(ifdNodeSize(e.child));
    else if (e.children) {
      if (e.children.length > 1) size += align2(e.children.length * 4);
      for (const c of e.children) size += align2(ifdNodeSize(c));
    } else if (e.blobs) {
      if (e.blobs.length > 1) size += align2(e.blobs.length * 4);
      for (const blob of e.blobs) size += align2(blob.length);
    } else if (e.data.length > 4) size += align2(e.data.length);
  }
  if (node.next) size += align2(ifdNodeSize(node.next));
  return size;
}

function writeIfdNode(out: Uint8Array, dv: DataView, node: IfdNode, off: number, little: boolean): number {
  const entries = [...node.entries].sort((a, b2) => a.tag - b2.tag);
  dv.setUint16(off, entries.length, little);
  let ext = off + 2 + entries.length * 12 + 4;
  entries.forEach((e, i) => {
    const eo = off + 2 + i * 12;
    dv.setUint16(eo, e.tag, little);
    dv.setUint16(eo + 2, e.type, little);
    dv.setUint32(eo + 4, e.count, little);
    if (e.child) {
      dv.setUint32(eo + 8, ext, little);
      ext += align2(writeIfdNode(out, dv, e.child, ext, little) - ext);
    } else if (e.children) {
      const childOffsets: number[] = [];
      let childPos = ext + (e.children.length > 1 ? align2(e.children.length * 4) : 0);
      for (const c of e.children) {
        childOffsets.push(childPos);
        childPos += align2(writeIfdNode(out, dv, c, childPos, little) - childPos);
      }
      if (e.children.length === 1) dv.setUint32(eo + 8, childOffsets[0] || 0, little);
      else {
        dv.setUint32(eo + 8, ext, little);
        childOffsets.forEach((co, j) => dv.setUint32(ext + j * 4, co, little));
      }
      ext = childPos;
    } else if (e.blobs) {
      const blobOffsets: number[] = [];
      let blobPos = ext + (e.blobs.length > 1 ? align2(e.blobs.length * 4) : 0);
      for (const blob of e.blobs) {
        blobOffsets.push(blobPos);
        out.set(blob, blobPos);
        blobPos += align2(blob.length);
      }
      if (e.blobs.length === 1) dv.setUint32(eo + 8, blobOffsets[0] || 0, little);
      else {
        dv.setUint32(eo + 8, ext, little);
        blobOffsets.forEach((bo, j) => dv.setUint32(ext + j * 4, bo, little));
      }
      ext = blobPos;
    } else if (e.data.length <= 4) {
      out.set(e.data, eo + 8);
    } else {
      dv.setUint32(eo + 8, ext, little);
      out.set(e.data, ext);
      ext += align2(e.data.length);
    }
  });
  if (node.next) {
    dv.setUint32(off + 2 + entries.length * 12, ext, little);
    ext += align2(writeIfdNode(out, dv, node.next, ext, little) - ext);
  } else {
    dv.setUint32(off + 2 + entries.length * 12, 0, little);
  }
  return ext;
}

function serializeTiff(node: IfdNode, little: boolean): Uint8Array {
  const total = 8 + align2(ifdNodeSize(node));
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  out.set(little ? [0x49, 0x49] : [0x4d, 0x4d], 0);
  dv.setUint16(2, 42, little);
  dv.setUint32(4, 8, little);
  writeIfdNode(out, dv, node, 8, little);
  return out;
}

function minimalOrientationTiff(orientation: number): Uint8Array {
  const node: IfdNode = {
    entries: [{ tag: 274, type: 3, count: 1, data: new Uint8Array([orientation, 0]) }],
  };
  return serializeTiff(node, true);
}

// Filter predicates ---------------------------------------------------------
const TIFF_STRUCTURAL = new Set([
  254, 255, 256, 257, 258, 259, 262, 263, 264, 265, 266, 273, 277, 278, 279, 280, 281, 284, 286, 287,
  288, 289, 290, 291, 292, 293, 297, 300, 301, 317, 318, 319, 320, 321, 322, 323, 324, 325, 326, 327,
  328, 330, 332, 334, 336, 338, 339, 340, 341, 342, 343, 344, 345, 346, 347, 512, 515, 517, 518, 519,
  520, 521, 529, 530, 531, 532, 33421, 33422,
]);
const isDngStructural = (tag: number) =>
  tag >= 50706 && tag <= 52536 && ![50735, 50740, 50827, 50972].includes(tag);

function filterIfd(node: IfdNode, keep: (e: IfdEntryNode, depth: number) => boolean, depth = 0): IfdNode {
  const entries: IfdEntryNode[] = [];
  for (const e of node.entries) {
    if (!keep(e, depth)) continue;
    const copy: IfdEntryNode = { ...e };
    if (e.child) copy.child = filterIfd(e.child, keep, depth + 1);
    if (e.children) { copy.children = e.children.map((c) => filterIfd(c, keep, depth + 1)); copy.count = copy.children.length; }
    entries.push(copy);
  }
  const out: IfdNode = { entries };
  if (node.next) out.next = filterIfd(node.next, keep, depth);
  return out;
}

// In-place scrub for RAW / BigTIFF / HEIF-Exif: zero metadata values.
const SCRUB_TAGS = new Set([
  270, 271, 272, 274, 282, 283, 285, 296, 305, 306, 315, 316, 33432, 33723, 34377, 34675, 36867, 36868,
  36880, 36881, 36882, 37500, 37510, 37520, 37521, 37522, 40091, 40092, 40093, 40094, 40095, 42016,
  42032, 42033, 42035, 42036, 42037, 50708, 50735, 50827, 700, 18246, 18249,
]);
function scrubTiffInPlace(b: Uint8Array, base: number, mode: CleanMode, keepIcc: boolean, keepOrientation: boolean): string[] {
  const removed: string[] = [];
  const order = ascii(b, base, 2);
  if (order !== 'II' && order !== 'MM') return removed;
  const little = order === 'II';
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const magic = dv.getUint16(base + 2, little);
  if (magic !== 42 && magic !== 43) return removed;
  const big = magic === 43;
  const readOff = (o: number) => big ? Number(dv.getBigUint64(o, little)) : dv.getUint32(o, little);
  const walk = (ifdOff: number, group: string, depth: number, seen: Set<number>) => {
    if (ifdOff <= 0 || base + ifdOff >= b.length || seen.has(ifdOff) || depth > 5) return;
    seen.add(ifdOff);
    const at = base + ifdOff;
    const count = big ? Number(dv.getBigUint64(at, little)) : dv.getUint16(at, little);
    const entrySize = big ? 20 : 12;
    const start = at + (big ? 8 : 2);
    let thumbOff = 0, thumbLen = 0;
    for (let i = 0; i < Math.min(count, 512); i++) {
      const eo = start + i * entrySize;
      if (eo + entrySize > b.length) break;
      const tag = dv.getUint16(eo, little);
      const type = dv.getUint16(eo + 2, little);
      const cnt = big ? Number(dv.getBigUint64(eo + 4, little)) : dv.getUint32(eo + 4, little);
      const size = (TYPE_SIZES[type] || 1) * cnt;
      const valueField = eo + (big ? 12 : 8);
      const dataOff = size <= (big ? 8 : 4) ? valueField : base + readOff(valueField);
      const nums = () => {
        const e: TiffEntry = { tag, type, count: cnt, valueOff: dataOff, data: b.subarray(dataOff, dataOff + size) };
        return readNums(b, e, little);
      };
      if (tag === 34665 || tag === 34853 || tag === 40965) {
        walk(nums()[0], tag === 34853 ? 'GPS' : 'EXIF', depth + 1, seen);
        continue;
      }
      if (tag === 330) { for (const o of nums()) walk(o, 'SubIFD', depth + 1, seen); continue; }
      if (tag === 513) thumbOff = nums()[0];
      if (tag === 514) thumbLen = nums()[0];
      const shouldScrub =
        group === 'GPS' ? (mode === 'all' || mode === 'gps')
        : mode === 'all' ? (SCRUB_TAGS.has(tag) && !(tag === 34675 && keepIcc) && !(tag === 274 && keepOrientation))
        : mode === 'exif' ? SCRUB_TAGS.has(tag) && tag !== 700 && tag !== 33723
        : mode === 'xmp' ? tag === 700
        : mode === 'iptc' ? tag === 33723 || tag === 34377
        : false;
      if (shouldScrub && dataOff >= base && dataOff + size <= b.length && size > 0) {
        b.fill(0, dataOff, dataOff + size);
        removed.push(`${group} ${TIFF_TAGS[tag] || GPS_TAGS[tag] || tag}`);
      }
    }
    if (mode === 'all' && thumbOff && thumbLen && base + thumbOff + thumbLen <= b.length) {
      b.fill(0, base + thumbOff, base + thumbOff + thumbLen);
      removed.push('Thumbnail image');
    }
    const nextPos = start + Math.min(count, 512) * entrySize;
    if (nextPos + (big ? 8 : 4) <= b.length) walk(readOff(nextPos), 'Thumbnail', depth, seen);
  };
  walk(big ? Number(dv.getBigUint64(base + 8, little)) : dv.getUint32(base + 4, little), 'EXIF', 0, new Set());
  return removed;
}

// ---------------------------------------------------------------- cleaners
function cleanJpeg(b: Uint8Array, opts: CleanOptions): CleanResult {
  const removed: string[] = [];
  const notes: string[] = [];
  const parts: Uint8Array[] = [b.subarray(0, 2)];
  let o = 2;
  let components = 3;
  let foundScan = false;
  // First pass: component count (for Adobe CMYK decision).
  for (let p = 2; p + 4 <= b.length;) {
    if (b[p] !== 0xff) break;
    const m = b[p + 1];
    if (m === 0xda || m === 0xd9) break;
    const len = u16be(b, p + 2);
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) components = b[p + 9];
    p += 2 + len;
  }
  while (o + 4 <= b.length) {
    if (b[o] !== 0xff) break;
    let marker = b[o + 1];
    while (marker === 0xff && o + 2 < b.length) { o++; marker = b[o + 1]; }
    if (marker === 0xd9) { parts.push(b.subarray(o, o + 2)); o += 2; break; }
    if (marker === 0xda) {
      // Scan data runs to the next real marker. Progressive JPEGs have
      // several SOS scans with table segments between them, so resume
      // the segment loop at that marker instead of assuming EOI.
      foundScan = true;
      const len = u16be(b, o + 2);
      const p = scanJpegData(b, o + 2 + len);
      parts.push(b.subarray(o, Math.min(b.length, p)));
      o = p;
      if (o + 1 < b.length && b[o] === 0xff && b[o + 1] === 0xd9) {
        parts.push(b.subarray(o, o + 2));
        o += 2;
        break;
      }
      if (o >= b.length) break;
      continue;
    }
    const len = u16be(b, o + 2);
    if (len < 2 || o + 2 + len > b.length) { parts.push(b.subarray(o)); o = b.length; break; }
    const seg = b.subarray(o + 4, o + 2 + len);
    const whole = b.subarray(o, o + 2 + len);
    const isExif = marker === 0xe1 && strAt(seg, 0, 'Exif\0\0');
    const isXmp = marker === 0xe1 && (strAt(seg, 0, 'http://ns.adobe.com/xap/1.0/\0') || strAt(seg, 0, 'http://ns.adobe.com/xmp/extension/\0'));
    const isIcc = marker === 0xe2 && strAt(seg, 0, 'ICC_PROFILE\0');
    const isMpf = marker === 0xe2 && strAt(seg, 0, 'MP Extension\0');
    const isPhotoshop = marker === 0xed && strAt(seg, 0, 'Photoshop 3.0');
    const isComment = marker === 0xfe;
    const isJfif = marker === 0xe0 && strAt(seg, 0, 'JFIF\0');
    const isAdobe = marker === 0xee && strAt(seg, 0, 'Adobe');
    const isApp = marker >= 0xe0 && marker <= 0xef;

    if (opts.mode === 'all') {
      if (isJfif) {
        // Keep JFIF header, drop its thumbnail.
        const head = new Uint8Array(20);
        head.set([0xff, 0xe0, 0, 16]);
        head.set(seg.subarray(0, 12), 4);
        head[16] = 0; head[17] = 0;
        parts.push(head.subarray(0, 18));
        if (seg[12] && seg[13]) removed.push('JFIF thumbnail');
      } else if (isExif && opts.keepOrientation) {
        const parsed = parseTiffNode(b, o + 4 + 6);
        const orientEntry = parsed?.node.entries.find((e) => e.tag === 274);
        const orient = orientEntry && parsed ? readNums(b, orientEntry as unknown as TiffEntry, parsed.little)[0] : 0;
        if (orient > 1) {
          const tiff = minimalOrientationTiff(orient);
          const segOut = new Uint8Array(4 + 6 + tiff.length);
          segOut.set([0xff, 0xe1, (6 + tiff.length + 2) >> 8, (6 + tiff.length + 2) & 255]);
          segOut.set([0x45, 0x78, 0x69, 0x66, 0, 0], 4);
          segOut.set(tiff, 10);
          parts.push(segOut);
          removed.push('EXIF (orientation kept)');
        } else removed.push('EXIF');
      } else if (isIcc && opts.keepIcc) parts.push(whole);
      else if (isAdobe && components === 4) { parts.push(whole); notes.push('Adobe APP14 kept: required for CMYK colour interpretation.'); }
      else if (isApp || isComment) removed.push(isExif ? 'EXIF' : isXmp ? 'XMP' : isIcc ? 'ICC profile' : isMpf ? 'MPF (multi-picture)' : isPhotoshop ? 'Photoshop IRB / IPTC' : isComment ? 'Comment' : marker === 0xeb ? 'C2PA/JUMBF' : `APP${marker - 0xe0} segment`);
      else parts.push(whole);
    } else if (opts.mode === 'gps' && isExif) {
      const parsed = parseTiffNode(b, o + 4 + 6);
      if (parsed) {
        const filtered = filterIfd(parsed.node, (e) => e.tag !== 34853);
        const tiff = serializeTiff(filtered, parsed.little);
        const segOut = new Uint8Array(4 + 6 + tiff.length);
        segOut.set([0xff, 0xe1, (6 + tiff.length + 2) >> 8, (6 + tiff.length + 2) & 255]);
        segOut.set([0x45, 0x78, 0x69, 0x66, 0, 0], 4);
        segOut.set(tiff, 10);
        parts.push(segOut);
        removed.push('GPS');
      } else parts.push(whole);
    } else if (opts.mode === 'gps' && isXmp) {
      const xml = td.decode(seg.subarray(29)).replace(/\s*exif:GPS\w+="[^"]*"/g, '').replace(/<exif:GPS\w+>[^<]*<\/exif:GPS\w+>/g, '');
      const head = seg.subarray(0, 29);
      const body = new TextEncoder().encode(xml);
      const segOut = new Uint8Array(4 + head.length + body.length);
      const total = head.length + body.length + 2;
      segOut.set([0xff, 0xe1, total >> 8, total & 255]);
      segOut.set(head, 4); segOut.set(body, 4 + head.length);
      parts.push(segOut);
      removed.push('XMP GPS properties');
    } else if (
      (opts.mode === 'exif' && isExif) || (opts.mode === 'xmp' && isXmp) ||
      (opts.mode === 'iptc' && isPhotoshop) || (opts.mode === 'comments' && isComment)
    ) {
      removed.push(opts.mode.toUpperCase());
    } else parts.push(whole);
    o += 2 + len;
  }
  if (!foundScan && opts.mode === 'all')
    throw new Error('Could not parse this JPEG structure safely — file left untouched rather than risk corrupting it.');
  if (o < b.length && opts.mode === 'all') removed.push(`Trailing data (${(b.length - o).toLocaleString()} bytes)`);
  else if (o < b.length) parts.push(b.subarray(o));
  return { bytes: concat(parts), removed, notes };
}

function cleanPng(b: Uint8Array, opts: CleanOptions): CleanResult {
  const removed: string[] = [];
  const parts: Uint8Array[] = [b.subarray(0, 8)];
  let o = 8;
  let orientation = 0;
  // Pre-read orientation for keep-orientation.
  if (opts.keepOrientation && opts.mode === 'all') {
    for (let p = 8; p + 12 <= b.length;) {
      const len = u32be(b, p), type = ascii(b, p + 4, 4);
      if (type === 'eXIf') {
        const parsed = parseTiffNode(b, p + 8);
        const oe = parsed?.node.entries.find((e) => e.tag === 274);
        orientation = oe && parsed ? readNums(b, oe as unknown as TiffEntry, parsed.little)[0] : 0;
      }
      p += 12 + len;
      if (type === 'IEND') break;
    }
  }
  const crcTable = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  const crc32 = (data: Uint8Array) => {
    let c = 0xffffffff;
    for (const byte of data) c = crcTable[(c ^ byte) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const makeChunk = (type: string, data: Uint8Array) => {
    const out = new Uint8Array(12 + data.length);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, data.length);
    out.set(new TextEncoder().encode(type), 4);
    out.set(data, 8);
    dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
    return out;
  };
  while (o + 12 <= b.length) {
    const len = u32be(b, o);
    const type = ascii(b, o + 4, 4);
    const data = b.subarray(o + 8, Math.min(b.length, o + 8 + len));
    const whole = b.subarray(o, Math.min(b.length, o + 12 + len));
    const isText = type === 'tEXt' || type === 'zTXt' || type === 'iTXt';
    const textKey = isText ? ascii(data, 0, Math.max(0, data.indexOf(0))) : '';
    const isXmp = isText && textKey === 'XML:com.adobe.xmp';
    let keep = true;
    if (opts.mode === 'all') {
      if (PNG_KEEP_STRUCTURAL.has(type)) keep = true;
      else if (type === 'iCCP' && opts.keepIcc) keep = true;
      else if ((type === 'sRGB' || type === 'gAMA' || type === 'cHRM') && opts.keepIcc) keep = true;
      else keep = false;
    } else if (opts.mode === 'exif' && type === 'eXIf') keep = false;
    else if (opts.mode === 'xmp' && isXmp) keep = false;
    else if (opts.mode === 'comments' && isText && !isXmp) keep = false;
    else if (opts.mode === 'gps' && type === 'eXIf') {
      const parsed = parseTiffNode(data, 0);
      if (parsed) {
        parts.push(makeChunk('eXIf', serializeTiff(filterIfd(parsed.node, (e) => e.tag !== 34853), parsed.little)));
        removed.push('GPS');
        o += 12 + len;
        continue;
      }
    }
    if (keep) parts.push(whole);
    else removed.push(type === 'eXIf' ? 'EXIF' : isXmp ? 'XMP' : type === 'iCCP' ? 'ICC profile' : type === 'caBX' ? 'C2PA' : isText ? `Text (${textKey})` : type);
    o += 12 + len;
    if (type === 'IEND') {
      if (o < b.length && opts.mode === 'all') removed.push(`Trailing data (${(b.length - o).toLocaleString()} bytes)`);
      else if (o < b.length) parts.push(b.subarray(o));
      break;
    }
  }
  if (opts.mode === 'all' && opts.keepOrientation && orientation > 1) {
    // Insert minimal eXIf right after IHDR.
    const exifChunk = makeChunk('eXIf', minimalOrientationTiff(orientation));
    parts.splice(2, 0, exifChunk);
    removed.push('EXIF (orientation kept)');
  }
  return { bytes: concat(parts), removed, notes: [] };
}

function cleanGif(b: Uint8Array, opts: CleanOptions): CleanResult {
  const removed: string[] = [];
  const parts: Uint8Array[] = [];
  let o = 13;
  if (b[10] & 0x80) o += 3 * (1 << ((b[10] & 7) + 1));
  parts.push(b.subarray(0, o));
  while (o < b.length) {
    const marker = b[o];
    if (marker === 0x3b) { parts.push(b.subarray(o, o + 1)); o++; break; }
    if (marker === 0x21) {
      const label = b[o + 1];
      if (label === 0xf9) { const r = gifSubBlocks(b, o + 2); parts.push(b.subarray(o, r.end)); o = r.end; continue; }
      if (label === 0xff) {
        const appLen = b[o + 2];
        const app = ascii(b, o + 3, appLen);
        const r = gifSubBlocks(b, o + 3 + appLen);
        const isXmp = app.startsWith('XMP Data');
        const isIcc = app.startsWith('ICCRGBG');
        const keep = app.startsWith('NETSCAPE') ||
          (opts.mode !== 'all' && !(opts.mode === 'xmp' && isXmp)) ||
          (isIcc && opts.keepIcc);
        if (keep) parts.push(b.subarray(o, r.end));
        else removed.push(isXmp ? 'XMP' : isIcc ? 'ICC profile' : `Application extension (${app.trim()})`);
        o = r.end; continue;
      }
      const r = gifSubBlocks(b, o + 2);
      const drop = opts.mode === 'all' || (opts.mode === 'comments' && label === 0xfe);
      if (drop) removed.push(label === 0xfe ? 'Comment' : label === 0x01 ? 'Plain text' : 'Extension');
      else parts.push(b.subarray(o, r.end));
      o = r.end;
    } else if (marker === 0x2c) {
      let p = o + 10;
      if (b[o + 9] & 0x80) p += 3 * (1 << ((b[o + 9] & 7) + 1));
      p++;
      const end = gifSubBlocks(b, p).end;
      parts.push(b.subarray(o, end));
      o = end;
    } else break;
  }
  if (o < b.length) {
    if (opts.mode === 'all') removed.push(`Trailing data (${(b.length - o).toLocaleString()} bytes)`);
    else parts.push(b.subarray(o));
  }
  return { bytes: concat(parts), removed, notes: [] };
}

function cleanWebp(b: Uint8Array, opts: CleanOptions): CleanResult {
  const removed: string[] = [];
  const chunks: { type: string; data: Uint8Array }[] = [];
  let o = 12;
  let orientation = 0;
  while (o + 8 <= b.length) {
    const type = ascii(b, o, 4);
    const len = u32le(b, o + 4);
    const data = b.subarray(o + 8, Math.min(b.length, o + 8 + len));
    chunks.push({ type, data: new Uint8Array(data) });
    if (type === 'EXIF') {
      const base = strAt(data, 0, 'Exif\0\0') ? 6 : 0;
      const pn = parseTiffNode(data, base);
      const oe = pn?.node.entries.find((e) => e.tag === 274);
      orientation = oe && pn ? readNums(data, oe as unknown as TiffEntry, pn.little)[0] : 0;
    }
    o += 8 + len + (len % 2);
  }
  const kept: { type: string; data: Uint8Array }[] = [];
  for (const c of chunks) {
    let keep = true;
    if (opts.mode === 'all') {
      if (c.type === 'EXIF' || c.type === 'XMP ') keep = false;
      else if (c.type === 'ICCP' && !opts.keepIcc) keep = false;
      else if (!['VP8 ', 'VP8L', 'VP8X', 'ALPH', 'ANIM', 'ANMF', 'ICCP'].includes(c.type)) keep = false;
    } else if (opts.mode === 'exif' && c.type === 'EXIF') keep = false;
    else if (opts.mode === 'xmp' && c.type === 'XMP ') keep = false;
    else if (opts.mode === 'gps' && c.type === 'EXIF') {
      const base = strAt(c.data, 0, 'Exif\0\0') ? 6 : 0;
      const parsed = parseTiffNode(c.data, base);
      if (parsed) {
        kept.push({ type: 'EXIF', data: serializeTiff(filterIfd(parsed.node, (e) => e.tag !== 34853), parsed.little) });
        removed.push('GPS');
        continue;
      }
    }
    if (keep) kept.push(c);
    else removed.push(c.type === 'EXIF' ? 'EXIF' : c.type === 'XMP ' ? 'XMP' : c.type === 'ICCP' ? 'ICC profile' : c.type.trim());
  }
  if (opts.mode === 'all' && opts.keepOrientation && orientation > 1) {
    kept.push({ type: 'EXIF', data: minimalOrientationTiff(orientation) });
    removed.push('EXIF (orientation kept)');
  }
  // Fix VP8X feature flags to match surviving chunks.
  const has = (t: string) => kept.some((c) => c.type === t);
  for (const c of kept) {
    if (c.type === 'VP8X' && c.data.length >= 10) {
      let flags = c.data[0];
      flags = has('ICCP') ? flags | 0x20 : flags & ~0x20;
      flags = has('EXIF') ? flags | 0x08 : flags & ~0x08;
      flags = has('XMP ') ? flags | 0x04 : flags & ~0x04;
      c.data[0] = flags;
    }
  }
  const body: Uint8Array[] = [new TextEncoder().encode('WEBP')];
  for (const c of kept) {
    const head = new Uint8Array(8);
    head.set(new TextEncoder().encode(c.type));
    new DataView(head.buffer).setUint32(4, c.data.length, true);
    body.push(head, c.data);
    if (c.data.length % 2) body.push(new Uint8Array([0]));
  }
  const bodyBytes = concat(body);
  const out = new Uint8Array(8 + bodyBytes.length);
  out.set(new TextEncoder().encode('RIFF'));
  new DataView(out.buffer).setUint32(4, bodyBytes.length, true);
  out.set(bodyBytes, 8);
  return { bytes: out, removed, notes: [] };
}

function cleanTiff(b: Uint8Array, opts: CleanOptions, format: string): CleanResult {
  const notes: string[] = [];
  if (isRawFormat(format) || (ascii(b, 0, 2) === 'II' && u16le(b, 2) === 43) || (ascii(b, 0, 2) === 'MM' && u16be(b, 2) === 43)) {
    const copy = new Uint8Array(b);
    const removed = scrubTiffInPlace(copy, 0, opts.mode, opts.keepIcc, opts.keepOrientation);
    notes.push('Metadata overwritten in place — file size unchanged, structure preserved.');
    return { bytes: copy, removed, notes };
  }
  const parsed = parseTiffNode(b, 0);
  if (!parsed) throw new Error('Could not parse TIFF structure.');
  const removed: string[] = [];
  let filtered: IfdNode;
  if (opts.mode === 'all') {
    filtered = filterIfd(parsed.node, (e) => {
      const keep = TIFF_STRUCTURAL.has(e.tag) || isDngStructural(e.tag) ||
        (e.tag === 34675 && opts.keepIcc) || (e.tag === 274 && opts.keepOrientation) ||
        e.tag === 34665 || e.tag === 40965;
      if (!keep && e.tag !== 34853) removed.push(TIFF_TAGS[e.tag] || `Tag ${e.tag}`);
      if (e.tag === 34853) removed.push('GPS');
      return keep && e.tag !== 34853;
    });
    // Drop thumbnail IFD (NewSubfileType=1), keep extra pages.
    let node: IfdNode | undefined = filtered;
    while (node?.next) {
      const sub = node.next.entries.find((e) => e.tag === 254);
      const isThumb = sub ? (sub.data[0] | (sub.data[1] << 8)) === 1 : !!node.next.entries.find((e) => e.tag === 513);
      if (isThumb) { node.next = node.next.next; removed.push('Thumbnail IFD'); }
      else node = node.next;
    }
    // EXIF sub-IFD: keep only structural-ish entries (dimensions, colour space).
    const exifKeep = new Set([40961, 40962, 40963, 37121, 41730, 33421, 33422]);
    const scrubExif = (n: IfdNode) => {
      for (const e of n.entries) {
        if (e.tag === 34665 && e.child) e.child.entries = e.child.entries.filter((x) => exifKeep.has(x.tag) || x.tag === 40965);
        if (e.child) scrubExif(e.child);
        e.children?.forEach(scrubExif);
      }
      if (n.next) scrubExif(n.next);
    };
    scrubExif(filtered);
  } else if (opts.mode === 'gps') {
    filtered = filterIfd(parsed.node, (e) => e.tag !== 34853);
    removed.push('GPS');
  } else if (opts.mode === 'exif') {
    filtered = filterIfd(parsed.node, (e) => ![34665, 37500, 36867, 36868].includes(e.tag));
    removed.push('EXIF');
  } else if (opts.mode === 'xmp') {
    filtered = filterIfd(parsed.node, (e) => e.tag !== 700);
    removed.push('XMP');
  } else if (opts.mode === 'iptc') {
    filtered = filterIfd(parsed.node, (e) => e.tag !== 33723 && e.tag !== 34377);
    removed.push('IPTC / Photoshop');
  } else {
    filtered = parsed.node;
    notes.push('TIFF has no comment fields separate from description tags — use "All metadata".');
  }
  return { bytes: serializeTiff(filtered, parsed.little), removed: [...new Set(removed)], notes };
}

function cleanIsobmff(b: Uint8Array, opts: CleanOptions): CleanResult {
  const copy = new Uint8Array(b);
  const removed: string[] = [];
  const notes = ['Metadata payloads overwritten in place — container offsets preserved, file stays valid.'];
  const top = parseBoxes(copy, 0, copy.length);
  const meta = top.find((x) => x.type === 'meta');
  // Reuse reader logic to find items: parse iinf + iloc again on the copy.
  const itemTypes = new Map<number, string>();
  const extents = new Map<number, { offset: number; length: number }[]>();
  if (meta) {
    const children = parseBoxes(copy, meta.start + meta.header + 4, meta.start + meta.size);
    const iinf = children.find((x) => x.type === 'iinf');
    if (iinf) {
      const version = copy[iinf.start + iinf.header];
      const entries = parseBoxes(copy, iinf.start + iinf.header + 4 + (version === 0 ? 2 : 4), iinf.start + iinf.size);
      for (const e of entries) {
        if (e.type === 'infe' && copy[e.start + e.header] >= 2)
          itemTypes.set(u16be(copy, e.start + e.header + 4), ascii(copy, e.start + e.header + 8, 4));
      }
    }
    const iloc = children.find((x) => x.type === 'iloc');
    if (iloc) {
      let p = iloc.start + iloc.header;
      const version = copy[p]; p += 4;
      const offsetSize = copy[p] >> 4, lengthSize = copy[p] & 15; p++;
      const baseOffsetSize = copy[p] >> 4, indexSize = version === 1 || version === 2 ? copy[p] & 15 : 0; p++;
      const itemCount = version < 2 ? u16be(copy, p) : u32be(copy, p);
      p += version < 2 ? 2 : 4;
      const readInt = (size: number) => { let v = 0; for (let i = 0; i < size; i++) v = v * 256 + copy[p++]; return v; };
      for (let i = 0; i < itemCount && p < iloc.start + iloc.size; i++) {
        const id = version < 2 ? u16be(copy, p) : u32be(copy, p);
        p += version < 2 ? 2 : 4;
        let construction = 0;
        if (version === 1 || version === 2) { construction = u16be(copy, p); p += 2; }
        p += 2;
        const baseOffset = readInt(baseOffsetSize);
        const extentCount = u16be(copy, p); p += 2;
        const list: { offset: number; length: number }[] = [];
        for (let j = 0; j < extentCount; j++) {
          if ((version === 1 || version === 2) && indexSize) readInt(indexSize);
          const off = readInt(offsetSize);
          const len = readInt(lengthSize);
          if (construction === 0) list.push({ offset: baseOffset + off, length: len });
        }
        extents.set(id, list);
      }
    }
  }
  for (const [id, type] of itemTypes) {
    const exts = extents.get(id) || [];
    if (type === 'Exif' && (opts.mode === 'all' || opts.mode === 'exif' || opts.mode === 'gps')) {
      for (const e of exts) {
        if (opts.mode === 'gps') {
          const tiffOff = u32be(copy, e.offset);
          removed.push(...scrubTiffInPlace(copy, e.offset + 4 + tiffOff, 'gps', opts.keepIcc, opts.keepOrientation));
        } else {
          copy.fill(0, e.offset, Math.min(copy.length, e.offset + e.length));
          removed.push('EXIF item');
        }
      }
    }
    if (type === 'mime' && (opts.mode === 'all' || opts.mode === 'xmp')) {
      for (const e of exts) {
        const text = td.decode(copy.subarray(e.offset, e.offset + Math.min(64, e.length)));
        if (text.includes('xmp') || text.includes('rdf') || opts.mode === 'all') {
          copy.fill(0, e.offset, Math.min(copy.length, e.offset + e.length));
          removed.push('XMP item');
        }
      }
    }
  }
  if (opts.mode === 'all') {
    for (const box of top) {
      if (box.type === 'uuid' || box.type === 'udta') {
        copy.fill(0, box.start + box.header, box.start + box.size);
        removed.push(box.type === 'uuid' ? 'UUID/C2PA box' : 'User data box');
      }
    }
  }
  return { bytes: copy, removed: [...new Set(removed)], notes };
}

function cleanJxl(b: Uint8Array, opts: CleanOptions): CleanResult {
  if (startsWith(b, [0xff, 0x0a])) return { bytes: b, removed: [], notes: ['Raw codestream has no metadata.'] };
  const removed: string[] = [];
  const parts: Uint8Array[] = [];
  for (const box of parseBoxes(b, 0, b.length)) {
    const drop =
      (opts.mode === 'all' && ['Exif', 'xml ', 'jumb', 'jbrd'].includes(box.type)) ||
      (opts.mode === 'exif' && box.type === 'Exif') ||
      (opts.mode === 'xmp' && box.type === 'xml ');
    if (drop) removed.push(box.type === 'Exif' ? 'EXIF' : box.type === 'xml ' ? 'XMP' : box.type === 'jumb' ? 'C2PA' : 'JPEG reconstruction data');
    else parts.push(b.subarray(box.start, box.start + box.size));
  }
  if (opts.mode === 'gps') {
    // Scrub GPS inside the Exif box in place.
    const out = concat(parts);
    for (const box of parseBoxes(out, 0, out.length)) {
      if (box.type === 'Exif') {
        const dataOff = box.start + box.header;
        const tiffOff = u32be(out, dataOff);
        removed.push(...scrubTiffInPlace(out, dataOff + 4 + tiffOff, 'gps', opts.keepIcc, opts.keepOrientation));
      }
    }
    return { bytes: out, removed, notes: [] };
  }
  return { bytes: concat(parts), removed, notes: [] };
}

function cleanSvg(b: Uint8Array, opts: CleanOptions): CleanResult {
  let text = td.decode(b);
  const removed: string[] = [];
  const strip = (re: RegExp, label: string) => {
    const next = text.replace(re, '');
    if (next !== text) removed.push(label);
    text = next;
  };
  if (opts.mode === 'all' || opts.mode === 'comments') strip(/<!--[\s\S]*?-->/g, 'Comments');
  if (opts.mode === 'all' || opts.mode === 'xmp') strip(/<metadata[\s\S]*?<\/metadata>/gi, 'Metadata element (RDF/XMP)');
  if (opts.mode === 'all') {
    strip(/<title[^>]*>[\s\S]*?<\/title>/gi, 'Title');
    strip(/<desc[^>]*>[\s\S]*?<\/desc>/gi, 'Description');
    strip(/\s(sodipodi|inkscape):[\w-]+="[^"]*"/g, 'Editor attributes');
    strip(/\s(dc|cc|rdf):[\w-]+="[^"]*"/g, 'Dublin Core attributes');
  }
  return { bytes: new TextEncoder().encode(text), removed, notes: [] };
}

async function cleanPdf(b: Uint8Array, opts: CleanOptions): Promise<CleanResult> {
  const removed: string[] = [];
  const notes: string[] = [];
  if (opts.mode !== 'all') {
    return { bytes: b, removed, notes: [`PDF metadata is removed as a whole — "${opts.mode}" mode does not apply. Use "All metadata".`] };
  }
  let bytes = b;
  const { probePdfEncryption, decryptPdfLossless } = await import('./qpdfDecrypt');
  try {
    const probe = await probePdfEncryption(b);
    if (probe.encrypted) {
      if (probe.requiresPassword) throw new Error('PDF needs a user password to open — unlock it first with the PDF password remover, then clean metadata.');
      bytes = await decryptPdfLossless(b);
      removed.push('Encryption/restrictions');
      notes.push('Encrypted PDF was decrypted losslessly before cleaning.');
    }
  } catch (e) {
    if ((e as Error).message.includes('user password')) throw e;
    notes.push('Encryption probe unavailable; attempting direct clean.');
  }
  const { PDFDocument, PDFName, PDFDict } = await import('pdf-lib');
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  const infoRef = doc.context.trailerInfo.Info;
  if (infoRef) {
    const info = doc.context.lookup(infoRef);
    if (info instanceof PDFDict) {
      for (const [k] of info.entries()) removed.push(`Info: ${k.decodeText()}`);
    }
    delete doc.context.trailerInfo.Info;
  }
  const catalog = doc.catalog;
  if (catalog.get(PDFName.of('Metadata'))) { catalog.delete(PDFName.of('Metadata')); removed.push('XMP metadata stream'); }
  if (catalog.get(PDFName.of('PieceInfo'))) { catalog.delete(PDFName.of('PieceInfo')); removed.push('PieceInfo'); }
  if (catalog.get(PDFName.of('MarkInfo'))) { /* structural, keep */ }
  const out = await doc.save({ useObjectStreams: false });
  return { bytes: out, removed, notes };
}

export async function cleanMetadata(b: Uint8Array, filename: string, opts: CleanOptions): Promise<CleanResult> {
  const det = detectFormat(b, filename);
  switch (det.format) {
    case 'JPEG': return cleanJpeg(b, opts);
    case 'PNG': return cleanPng(b, opts);
    case 'GIF': return cleanGif(b, opts);
    case 'WebP': return cleanWebp(b, opts);
    case 'PDF': return cleanPdf(b, opts);
    case 'JPEG XL': return cleanJxl(b, opts);
    case 'HEIC': case 'HEIF': case 'AVIF': case 'Canon CR3': case 'MP4/MOV': return cleanIsobmff(b, opts);
    case 'SVG': return cleanSvg(b, opts);
    case 'PSD': {
      const copy = new Uint8Array(b);
      let o = 26;
      const colorModeLen = u32be(copy, o); o += 4 + colorModeLen;
      const resLen = u32be(copy, o);
      const removed: string[] = [];
      if (opts.mode === 'all' && resLen) {
        if (opts.keepIcc) {
          // Keep only the ICC resource block.
          const res = copy.subarray(o + 4, o + 4 + resLen);
          const keptBlocks: Uint8Array[] = [];
          let p = 0;
          while (p + 8 <= res.length && strAt(res, p, '8BIM')) {
            const id = u16be(res, p + 4);
            let q = p + 6;
            const nameLen = res[q]; q += 1 + nameLen; if ((1 + nameLen) % 2) q++;
            const size = u32be(res, q); q += 4;
            const blockEnd = q + size + (size % 2);
            if (id === 0x040f) keptBlocks.push(res.slice(p, blockEnd));
            p = blockEnd;
          }
          const kept = concat(keptBlocks);
          const out = concat([copy.subarray(0, o), new Uint8Array(4), kept, copy.subarray(o + 4 + resLen)]);
          new DataView(out.buffer).setUint32(o, kept.length);
          removed.push('Image resources (ICC kept)');
          return { bytes: out, removed, notes: [] };
        }
        const out = concat([copy.subarray(0, o), new Uint8Array(4), copy.subarray(o + 4 + resLen)]);
        removed.push('Image resources (EXIF/XMP/IPTC/thumbnail)');
        return { bytes: out, removed, notes: [] };
      }
      return { bytes: copy, removed, notes: opts.mode === 'all' ? [] : ['PSD resources are removed as a whole in "All metadata" mode.'] };
    }
    case 'BMP': {
      const copy = new Uint8Array(b);
      const removed: string[] = [];
      const dataOff = u32le(copy, 10), imgSize = u32le(copy, 34);
      let out = copy;
      if (opts.mode === 'all' && imgSize && dataOff + imgSize < copy.length) {
        out = copy.slice(0, dataOff + imgSize);
        removed.push('Trailing data');
      }
      const dib = u32le(out, 14);
      if (opts.mode === 'all' && dib >= 124 && !opts.keepIcc) {
        const profOff = u32le(out, 14 + 112), profSize = u32le(out, 14 + 116);
        if (profSize && profOff + profSize <= out.length) {
          out.fill(0, profOff, profOff + profSize);
          new DataView(out.buffer).setUint32(14 + 116, 0, true);
          removed.push('ICC profile');
        }
      }
      return { bytes: out, removed, notes: [] };
    }
    case 'ICO': case 'CUR': {
      // Clean embedded PNGs recursively; rebuild directory.
      const n = u16le(b, 4);
      const entries: { head: Uint8Array; data: Uint8Array }[] = [];
      const removed: string[] = [];
      for (let i = 0; i < n; i++) {
        const e = 6 + i * 16;
        const size = u32le(b, e + 8), off = u32le(b, e + 12);
        let data: Uint8Array = b.slice(off, off + size);
        if (startsWith(data, [0x89, 0x50, 0x4e, 0x47])) {
          const res = cleanPng(data, opts);
          data = res.bytes;
          removed.push(...res.removed.map((r) => `Icon ${i + 1}: ${r}`));
        }
        entries.push({ head: b.slice(e, e + 16), data });
      }
      const headerSize = 6 + n * 16;
      const parts: Uint8Array[] = [b.slice(0, 6)];
      let offset = headerSize;
      const heads: Uint8Array[] = [];
      for (const en of entries) {
        const head = new Uint8Array(en.head);
        const dv = new DataView(head.buffer);
        dv.setUint32(8, en.data.length, true);
        dv.setUint32(12, offset, true);
        heads.push(head);
        offset += en.data.length;
      }
      parts.push(...heads, ...entries.map((e) => e.data));
      return { bytes: concat(parts), removed, notes: [] };
    }
    case 'TGA': {
      const removed: string[] = [];
      let end = b.length;
      const footerAt = b.length - 26;
      if (footerAt > 0 && strAt(b, footerAt + 8, 'TRUEVISION-XFILE')) {
        const extOff = u32le(b, footerAt);
        const devOff = u32le(b, footerAt + 4);
        end = Math.min(...[footerAt, extOff || footerAt, devOff || footerAt].filter((x) => x > 0));
        if (opts.mode === 'all') removed.push('Extension area (author/comments) + footer');
        else return { bytes: b, removed, notes: ['TGA metadata is removed in "All metadata" mode.'] };
      }
      return { bytes: b.slice(0, end), removed, notes: [] };
    }
    case 'QOI': return { bytes: b, removed: [], notes: ['QOI has no metadata — file is already clean.'] };
    case 'DDS': return { bytes: b, removed: [], notes: ['DDS header carries no personal metadata.'] };
    case 'OpenEXR': {
      if (opts.mode !== 'all') return { bytes: b, removed: [], notes: ['EXR attributes are removed in "All metadata" mode.'] };
      const keepAttrs = new Set(['channels', 'compression', 'dataWindow', 'displayWindow', 'lineOrder', 'pixelAspectRatio', 'screenWindowCenter', 'screenWindowWidth', 'chunkCount', 'tiles', 'capabilities', 'dwaCompressionLevel']);
      const removed: string[] = [];
      const parts: Uint8Array[] = [b.subarray(0, 8)];
      let o = 8;
      while (o < b.length && b[o] !== 0) {
        const nameEnd = b.indexOf(0, o); const name = ascii(b, o, nameEnd - o);
        const typeEnd = b.indexOf(0, nameEnd + 1);
        const size = u32le(b, typeEnd + 1);
        const attrEnd = typeEnd + 5 + size;
        if (keepAttrs.has(name)) parts.push(b.subarray(o, attrEnd));
        else removed.push(name);
        o = attrEnd;
      }
      parts.push(new Uint8Array([0]));
      const headerLen = o + 1;
      const newHeader = concat(parts);
      const delta = newHeader.length - headerLen;
      const rest = new Uint8Array(b.subarray(headerLen));
      // Chunk offset table follows the header; adjust absolute offsets.
      const chunkCountAttr = (() => {
        let p = 8;
        while (p < b.length && b[p] !== 0) {
          const nameEnd = b.indexOf(0, p); const name = ascii(b, p, nameEnd - p);
          const typeEnd = b.indexOf(0, nameEnd + 1);
          const size = u32le(b, typeEnd + 1);
          if (name === 'chunkCount') return u32le(b, typeEnd + 5);
          p = typeEnd + 5 + size;
        }
        return 0;
      })();
      if (delta !== 0 && chunkCountAttr > 0) {
        const dv = new DataView(rest.buffer);
        for (let i = 0; i < chunkCountAttr && i * 8 + 8 <= rest.length; i++) {
          const v = dv.getBigUint64(i * 8, true);
          dv.setBigUint64(i * 8, v + BigInt(delta), true);
        }
      }
      return { bytes: concat([newHeader, rest]), removed, notes: delta !== 0 && !chunkCountAttr ? ['Header shrank; chunk offsets could not be adjusted (no chunkCount) — verify the file opens.'] : [] };
    }
    case 'Radiance HDR': {
      const text = tdLatin.decode(b);
      const lines = text.split('\n');
      const removed: string[] = [];
      const kept = lines.filter((line, idx) => {
        if (idx === 0) return true;
        if (line.startsWith('#')) { removed.push('Comment'); return opts.mode !== 'all' && opts.mode !== 'comments'; }
        if (/^(EXPOSURE|COLORCORR|PIXASPECT|SOFTWARE|CAPDATE|GMT|YDEPTH)=/.test(line)) {
          removed.push(line.split('=')[0]);
          return opts.mode !== 'all';
        }
        return true;
      });
      return { bytes: new TextEncoder().encode(kept.join('\n')), removed: [...new Set(removed)], notes: [] };
    }
    case 'Netpbm (PPM/PGM/PBM/PAM)': {
      // Header comments only; binary raster may contain '#', so limit to header.
      const headLen = Math.min(b.length, 8192);
      const head = tdLatin.decode(b.subarray(0, headLen));
      const m = head.match(/^P[1-7](?:\s|#[^\n]*\n)+(\d+)\s+(\d+)(?:\s+(\d+))?\s/);
      if (!m) return { bytes: b, removed: [], notes: ['Could not parse Netpbm header.'] };
      const headerEnd = m[0].length;
      const cleanedHead = head.slice(0, headerEnd).replace(/#[^\n]*\n/g, '');
      const removed = head.slice(0, headerEnd).includes('#') ? ['Comments'] : [];
      if (opts.mode !== 'all' && opts.mode !== 'comments') return { bytes: b, removed: [], notes: [] };
      return { bytes: concat([new TextEncoder().encode(cleanedHead), b.subarray(headerEnd)]), removed, notes: [] };
    }
    default:
      if (det.format === 'TIFF' || det.format === 'Adobe DNG' || isRawFormat(det.format))
        return cleanTiff(b, opts, det.format);
      throw new Error(`Unsupported file type (${det.format}). Supported: JPEG, PNG, GIF, WebP, TIFF/DNG/RAW, HEIC/HEIF/AVIF, JPEG XL, BMP, ICO, PSD, SVG, TGA, QOI, EXR, HDR, Netpbm, PDF.`);
  }
}
