/**
 * STL Parser - Obliczanie objętości i wagi modelu 3D
 * Obsługuje format binarny i ASCII
 */

class STLParser {
  
  /**
   * Parsuj plik STL i zwróć informacje o modelu
   * @param {ArrayBuffer} buffer - Zawartość pliku
   * @returns {Object} - { triangles, volume_mm3, volume_cm3, boundingBox, dimensions }
   */
  static parse(buffer) {
    const dataView = new DataView(buffer);
    
    // Sprawdź czy plik jest ASCII czy binarny
    const isAscii = this.isAsciiSTL(buffer);
    
    let triangles;
    if (isAscii) {
      triangles = this.parseAscii(buffer);
    } else {
      triangles = this.parseBinary(dataView);
    }

    if (triangles.length === 0) {
      throw new Error('Plik STL nie zawiera żadnych trójkątów');
    }

    const volume_mm3 = this.calculateVolume(triangles);
    const volume_cm3 = volume_mm3 / 1000;
    const boundingBox = this.calculateBoundingBox(triangles);
    const dimensions = {
      x: boundingBox.max.x - boundingBox.min.x,
      y: boundingBox.max.y - boundingBox.min.y,
      z: boundingBox.max.z - boundingBox.min.z,
    };
    const surfaceArea_mm2 = this.calculateSurfaceArea(triangles);

    return {
      triangleCount: triangles.length,
      volume_mm3,
      volume_cm3,
      surfaceArea_mm2,
      surfaceArea_cm2: surfaceArea_mm2 / 100,
      boundingBox,
      dimensions,
      triangles
    };
  }

  /**
   * Sprawdź czy STL jest w formacie ASCII
   */
  static isAsciiSTL(buffer) {
    // Sprawdź czy rozmiar pliku idealnie odpowiada specyfikacji binarnego STL
    if (buffer.byteLength >= 84) {
      const dataView = new DataView(buffer);
      const numTriangles = dataView.getUint32(80, true);
      const expectedBinarySize = 84 + (numTriangles * 50);
      if (expectedBinarySize === buffer.byteLength) {
        return false; // W 100% binarny STL
      }
    }
    const decoder = new TextDecoder('ascii');
    const sample = decoder.decode(new Uint8Array(buffer, 0, Math.min(1024, buffer.byteLength)));
    return sample.includes('facet') && sample.includes('vertex');
  }

  /**
   * Parsuj binarny STL
   */
  static parseBinary(dataView) {
    const triangles = [];
    
    // Pomijamy 80-bajtowy nagłówek
    const numTriangles = dataView.getUint32(80, true);
    
    let offset = 84; // 80 header + 4 count

    for (let i = 0; i < numTriangles; i++) {
      // Normal (12 bytes)
      const nx = dataView.getFloat32(offset, true); offset += 4;
      const ny = dataView.getFloat32(offset, true); offset += 4;
      const nz = dataView.getFloat32(offset, true); offset += 4;

      // Vertex 1 (12 bytes)
      const v1x = dataView.getFloat32(offset, true); offset += 4;
      const v1y = dataView.getFloat32(offset, true); offset += 4;
      const v1z = dataView.getFloat32(offset, true); offset += 4;

      // Vertex 2 (12 bytes)
      const v2x = dataView.getFloat32(offset, true); offset += 4;
      const v2y = dataView.getFloat32(offset, true); offset += 4;
      const v2z = dataView.getFloat32(offset, true); offset += 4;

      // Vertex 3 (12 bytes)
      const v3x = dataView.getFloat32(offset, true); offset += 4;
      const v3y = dataView.getFloat32(offset, true); offset += 4;
      const v3z = dataView.getFloat32(offset, true); offset += 4;

      // Attribute byte count (2 bytes)
      offset += 2;

      triangles.push({
        normal: { x: nx, y: ny, z: nz },
        v1: { x: v1x, y: v1y, z: v1z },
        v2: { x: v2x, y: v2y, z: v2z },
        v3: { x: v3x, y: v3y, z: v3z }
      });
    }

    return triangles;
  }

  /**
   * Parsuj ASCII STL
   */
  static parseAscii(buffer) {
    const decoder = new TextDecoder('utf-8');
    const text = decoder.decode(buffer);
    const triangles = [];

    const facetRegex = /facet\s+normal\s+([\d.eE+-]+)\s+([\d.eE+-]+)\s+([\d.eE+-]+)\s+outer\s+loop\s+vertex\s+([\d.eE+-]+)\s+([\d.eE+-]+)\s+([\d.eE+-]+)\s+vertex\s+([\d.eE+-]+)\s+([\d.eE+-]+)\s+([\d.eE+-]+)\s+vertex\s+([\d.eE+-]+)\s+([\d.eE+-]+)\s+([\d.eE+-]+)\s+endloop\s+endfacet/gi;

    let match;
    while ((match = facetRegex.exec(text)) !== null) {
      triangles.push({
        normal: { x: parseFloat(match[1]), y: parseFloat(match[2]), z: parseFloat(match[3]) },
        v1: { x: parseFloat(match[4]), y: parseFloat(match[5]), z: parseFloat(match[6]) },
        v2: { x: parseFloat(match[7]), y: parseFloat(match[8]), z: parseFloat(match[9]) },
        v3: { x: parseFloat(match[10]), y: parseFloat(match[11]), z: parseFloat(match[12]) }
      });
    }

    return triangles;
  }

  /**
   * Oblicz objętość siatki (Signed Tetrahedron Volume Method)
   * Metoda oparta na twierdzeniu Gaussa o dywergencji
   */
  static calculateVolume(triangles) {
    let volume = 0;

    for (const tri of triangles) {
      const { v1, v2, v3 } = tri;
      
      // Objętość ze znakiem czworościanu utworzonego przez trójkąt i punkt początkowy
      volume += (
        v1.x * (v2.y * v3.z - v3.y * v2.z) -
        v2.x * (v1.y * v3.z - v3.y * v1.z) +
        v3.x * (v1.y * v2.z - v2.y * v1.z)
      ) / 6.0;
    }

    return Math.abs(volume); // mm³
  }

  /**
   * Oblicz pole powierzchni siatki
   */
  static calculateSurfaceArea(triangles) {
    let area = 0;

    for (const tri of triangles) {
      const { v1, v2, v3 } = tri;
      
      // Wektory krawędzi
      const ax = v2.x - v1.x, ay = v2.y - v1.y, az = v2.z - v1.z;
      const bx = v3.x - v1.x, by = v3.y - v1.y, bz = v3.z - v1.z;
      
      // Iloczyn wektorowy
      const cx = ay * bz - az * by;
      const cy = az * bx - ax * bz;
      const cz = ax * by - ay * bx;
      
      area += Math.sqrt(cx * cx + cy * cy + cz * cz) / 2;
    }

    return area; // mm²
  }

  /**
   * Oblicz bounding box modelu
   */
  static calculateBoundingBox(triangles) {
    const min = { x: Infinity, y: Infinity, z: Infinity };
    const max = { x: -Infinity, y: -Infinity, z: -Infinity };

    for (const tri of triangles) {
      for (const v of [tri.v1, tri.v2, tri.v3]) {
        min.x = Math.min(min.x, v.x);
        min.y = Math.min(min.y, v.y);
        min.z = Math.min(min.z, v.z);
        max.x = Math.max(max.x, v.x);
        max.y = Math.max(max.y, v.y);
        max.z = Math.max(max.z, v.z);
      }
    }

    return { min, max };
  }

  /**
   * Oszacuj wagę wydruku
   * @param {number} volumeCm3 - Objętość modelu w cm³
   * @param {number} infillPercent - Procent wypełnienia (0-100)
   * @param {number} density - Gęstość materiału w g/cm³ (PLA ≈ 1.24)
   * @param {number} wallThickness - Grubość ścianek w mm (domyślnie 0.8mm = 2 obrysy dla dyszy 0.4mm)
   * @param {number} surfaceAreaCm2 - Pole powierzchni w cm²
   * @returns {number} - Szacowana waga w gramach (skalibrowana pod rzeczywisty slicer)
   */
  static estimateWeight(volumeCm3, infillPercent, density = 1.24, wallThickness = 0.8, surfaceAreaCm2 = 0) {
    const wallThicknessCm = wallThickness / 10;
    const shellVolume = Math.min(surfaceAreaCm2 * wallThicknessCm, volumeCm3 * 0.95);
    const innerVolume = Math.max(volumeCm3 - shellVolume, 0);
    const infillVolume = innerVolume * (infillPercent / 100);
    const totalMaterialVolume = shellVolume + infillVolume;
    
    // Kalibracja pod rzeczywiste slicery FDM (32g rzeczywiste vs 37g z czystej siatki = ~0.865)
    const SLICER_CALIBRATION_FACTOR = 32.0 / 37.0;
    
    return totalMaterialVolume * density * SLICER_CALIBRATION_FACTOR;
  }

  /**
   * Oblicz cenę wydruku
   * @param {number} weightGrams - Waga w gramach
   * @param {number} pricePer100g - Cena za 100g materiału (domyślnie 100 zł dla PLA)
   * @param {number} shippingCost - Koszt wysyłki (16 zł)
   * @returns {Object} - { materialCost, shippingCost, totalCost }
   */
  static calculatePrice(weightGrams, pricePer100g = 100.00, shippingCost = 16.00) {
    const materialCost = (weightGrams / 100) * pricePer100g;
    const totalCost = materialCost + shippingCost;

    return {
      materialCost: Math.round(materialCost * 100) / 100,
      shippingCost,
      totalCost: Math.round(totalCost * 100) / 100
    };
  }
}

// Eksportuj jako globalny obiekt w przeglądarce
if (typeof window !== 'undefined') {
  window.STLParser = STLParser;
}
