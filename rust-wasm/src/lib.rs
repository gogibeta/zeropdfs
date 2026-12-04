use wasm_bindgen::prelude::*;

/// Fast RGBA background remover (signature / thumbmark / white background)
#[wasm_bindgen]
pub fn remove_background_rgba(data: &mut [u8], target_r: u8, target_g: u8, target_b: u8, tolerance: u8, ink_r: i16, ink_g: i16, ink_b: i16) {
    let tol = tolerance as i32;
    let recolor = ink_r >= 0 && ink_g >= 0 && ink_b >= 0;
    for chunk in data.chunks_exact_mut(4) {
        let dr = (chunk[0] as i32 - target_r as i32).abs();
        let dg = (chunk[1] as i32 - target_g as i32).abs();
        let db = (chunk[2] as i32 - target_b as i32).abs();
        let dist = (dr + dg + db) / 3;
        if dist <= tol {
            chunk[3] = 0;
        } else if dist <= tol + 24 {
            let factor = ((dist - tol) as f32 / 24.0).clamp(0.0, 1.0);
            chunk[3] = (chunk[3] as f32 * factor) as u8;
            if recolor {
                chunk[0] = ink_r as u8;
                chunk[1] = ink_g as u8;
                chunk[2] = ink_b as u8;
            }
        } else if recolor {
            chunk[0] = ink_r as u8;
            chunk[1] = ink_g as u8;
            chunk[2] = ink_b as u8;
        }
    }
}

/// Fast smart dark-mode inversion preserving low-saturation vs colorful regions
#[wasm_bindgen]
pub fn smart_invert_rgba(data: &mut [u8], preserve_photos: bool) {
    for chunk in data.chunks_exact_mut(4) {
        let r = chunk[0];
        let g = chunk[1];
        let b = chunk[2];
        let max_c = r.max(g).max(b);
        let min_c = r.min(g).min(b);
        let sat = max_c.saturating_sub(min_c);
        if !preserve_photos || sat < 35 {
            chunk[0] = 255 - r;
            chunk[1] = 255 - g;
            chunk[2] = 255 - b;
        }
    }
}

/// Fast Shannon entropy calculator for File Inspector & PDF Size Analyzer
#[wasm_bindgen]
pub fn shannon_entropy(bytes: &[u8]) -> f64 {
    if bytes.is_empty() {
        return 0.0;
    }
    let mut counts = [0u32; 256];
    for &b in bytes {
        counts[b as usize] += 1;
    }
    let len = bytes.len() as f64;
    let mut entropy = 0.0;
    for &c in &counts {
        if c > 0 {
            let p = c as f64 / len;
            entropy -= p * p.log2();
        }
    }
    entropy
}
