/**
 * Druk3D Shop - Główna logika aplikacji
 * Zoptymalizowana pod kątem 10 Heurystyk Użyteczności Jakoba Nielsena
 */

(function() {
  'use strict';

  // === Stan aplikacji ===
  const state = {
    file: null,
    fileBuffer: null,
    modelData: null,
    config: null,
    
    infill: 20,
    material: 'PLA',
    materialDensity: 1.24,
    color: 'Biały',
    layerHeight: 0.2,
    
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    notes: '',
    
    inpostLockerId: null,
    inpostLockerName: '',
    inpostLockerAddress: '',
    
    estimatedWeight: 0,
    materialCost: 0,
    shippingCost: 16,
    totalCost: 0,
    
    orderId: null,
    currentStep: 1,
    maxReachedStep: 1
  };

  // Three.js Referencje
  let viewerCamera = null;
  let viewerControlsGroup = null;
  let defaultCameraPosition = null;
  let modelMeshMaterial = null;

  // Lazy-loading zewnętrznych bibliotek (Three.js, Stripe, InPost) — zero zbędnego JS i ciasteczek 3rd-party przy ładowaniu strony
  const loadedScripts = new Map();
  function loadScriptOnce(src) {
    if (loadedScripts.has(src)) return loadedScripts.get(src);
    const p = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('Nie udało się załadować skryptu: ' + src));
      document.head.appendChild(s);
    });
    loadedScripts.set(src, p);
    return p;
  }

  function loadCssOnce(href) {
    if (document.querySelector(`link[href="${href}"]`)) return;
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;
    document.head.appendChild(l);
  }

  // === Inicjalizacja ===
  document.addEventListener('DOMContentLoaded', async () => {
    // Sprawdź parametry URL (powrót ze Stripe)
    const params = new URLSearchParams(window.location.search);
    if (params.get('status') === 'success') {
      showSection('success');
      document.getElementById('success-order-id').textContent = 
        `Numer zamówienia: ${params.get('orderId') || ''}`;
      return;
    }
    if (params.get('status') === 'cancel') {
      showSection('cancel');
      return;
    }

    // Pobierz konfigurację z serwera
    try {
      const res = await fetch('/api/config');
      state.config = await res.json();
      state.shippingCost = state.config.shippingCost;
    } catch(e) {
      console.error('Nie można pobrać konfiguracji:', e);
      state.config = {
        pricePer100g: 100.00,
        shippingCost: 16.00,
        plaDensity: 1.24,
        materialPrices: {
          PLA: 100.00,
          PETG: 115.00,
          ABS: 130.00,
          TPU: 160.00
        }
      };
    }

    initDropzone();
    initOptions();
    initNavigation();
    initInPost();
    initFAQ();
    initChangeFile();
  });

  // === Dropzone (#1 Visibility of system status) ===
  function initDropzone() {
    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('file-input');

    fileInput.addEventListener('click', (e) => e.stopPropagation());
    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        fileInput.click();
      }
    });
    
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
    
    dropzone.addEventListener('dragleave', () => {
      dropzone.classList.remove('dragover');
    });
    
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      if (e.dataTransfer.files.length > 0) {
        handleFile(e.dataTransfer.files[0]);
      }
    });

    fileInput.addEventListener('change', (e) => {
      if (e.target.files.length > 0) {
        handleFile(e.target.files[0]);
      }
    });
  }

  // === Obsługa pliku ===
  async function handleFile(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    const allowedExts = ['stl', 'obj', '3mf', 'step', 'stp', 'iges', 'igs'];
    
    if (!allowedExts.includes(ext)) {
      showToast('Niedozwolony format pliku. Dozwolone: ' + allowedExts.join(', '), 'error');
      return;
    }

    state.file = file;

    // Aktualizuj dropzone
    const dropzone = document.getElementById('dropzone');
    dropzone.classList.add('has-file');
    
    const iconSpan = dropzone.querySelector('.dropzone__icon-container .material-symbols-outlined') || dropzone.querySelector('.dropzone__icon');
    if (iconSpan) iconSpan.textContent = 'check_circle';
    
    const textEl = dropzone.querySelector('.dropzone__text');
    if (textEl) textEl.textContent = file.name;
    
    const hintEl = dropzone.querySelector('.dropzone__hint');
    if (hintEl) hintEl.textContent = `${formatFileSize(file.size)} • Kliknij aby wybrać inny`;

    // Parsuj STL
    if (ext === 'stl') {
      showLoading('Analizowanie geometrii modelu 3D...');
      try {
        const buffer = await file.arrayBuffer();
        state.fileBuffer = buffer;
        state.modelData = STLParser.parse(buffer);
        
        // Pokaż kontener podglądu natychmiast, aby DOM poprawnie obliczył szerokość canvas
        document.getElementById('preview-container').classList.add('visible');
        displayModelInfo(state.modelData);
        updatePrice();
        document.getElementById('btn-to-step2').disabled = false;
        state.maxReachedStep = Math.max(state.maxReachedStep, 2);
        
        // Załaduj Three.js dopiero teraz (na żądanie) i zainicjalizuj podgląd 3D
        if (typeof THREE === 'undefined') {
          await loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js');
        }
        requestAnimationFrame(() => {
          init3DViewer(state.modelData);
        });
        
        showToast('Model 3D wczytany pomyślnie!', 'success');
      } catch(e) {
        console.error('Błąd parsowania STL:', e);
        showToast('Nie udało się odczytać pliku STL. Sprawdź czy plik nie jest pusty lub uszkodzony.', 'error');
      } finally {
        hideLoading();
      }
    } else {
      // Dla innych formatów
      document.getElementById('btn-to-step2').disabled = false;
      state.maxReachedStep = Math.max(state.maxReachedStep, 2);
      const info = document.getElementById('preview-container');
      info.classList.add('visible');
      info.innerHTML = `
        <div class="alert alert-warning" style="margin-top: 16px;">
          <span>⚠️</span>
          <span>Format ${ext.toUpperCase()} nie obsługuje automatycznego podglądu siatki. 
                Wycena zostanie potwierdzona po weryfikacji w slicerze. 
                Zalecamy format STL dla natychmiastowej wyceny i wizualizacji.</span>
        </div>
      `;
      showToast(`Wczytano plik ${ext.toUpperCase()}`, 'info');
    }
  }

  // === Reset / Zmiana pliku (#3 User control and freedom) ===
  function initChangeFile() {
    const btn = document.getElementById('btn-change-file');
    if (btn) {
      btn.addEventListener('click', () => {
        state.file = null;
        state.modelData = null;
        state.fileBuffer = null;
        
        const dropzone = document.getElementById('dropzone');
        dropzone.classList.remove('has-file');
        
        const iconSpan = dropzone.querySelector('.dropzone__icon-container .material-symbols-outlined') || dropzone.querySelector('.dropzone__icon');
        if (iconSpan) iconSpan.textContent = 'upload_file';
        
        const textEl = dropzone.querySelector('.dropzone__text');
        if (textEl) textEl.textContent = 'Przeciągnij plik tutaj lub kliknij, aby wybrać z dysku';
        
        const hintEl = dropzone.querySelector('.dropzone__hint');
        if (hintEl) hintEl.textContent = 'Obsługiwane formaty CAD/3D: STL, OBJ, 3MF, STEP • Maks. 100 MB';
        
        document.getElementById('file-input').value = '';
        document.getElementById('preview-container').classList.remove('visible');
        document.getElementById('btn-to-step2').disabled = true;
        state.maxReachedStep = 1;
        
        showToast('Możesz teraz przesłać nowy model 3D.', 'info');
      });
    }
  }

  // === Wyświetl informacje o modelu (#5 Error prevention) ===
  function displayModelInfo(data) {
    document.getElementById('dim-x').textContent = data.dimensions.x.toFixed(1) + ' mm';
    document.getElementById('dim-y').textContent = data.dimensions.y.toFixed(1) + ' mm';
    document.getElementById('dim-z').textContent = data.dimensions.z.toFixed(1) + ' mm';
    document.getElementById('model-volume').textContent = data.volume_cm3.toFixed(2) + ' cm³';
    document.getElementById('model-triangles').textContent = data.triangleCount.toLocaleString('pl-PL');
    document.getElementById('file-size').textContent = formatFileSize(state.file.size);

    // Weryfikacja wymiarów pod kątem standardowego pola roboczego (250x250x250mm)
    const warn = document.getElementById('dimension-warning');
    if (warn) {
      if (data.dimensions.x > 250 || data.dimensions.y > 250 || data.dimensions.z > 250) {
        warn.style.display = 'inline-block';
        showToast('Uwaga: model przekracza wymiary 250 mm. Może wymagać podziału na części.', 'warning');
      } else {
        warn.style.display = 'none';
      }
    }
  }

  // === Podgląd 3D (Three.js) z obsługą kolorów (#2 Match system with real world) ===
  function init3DViewer(modelData) {
    const canvas = document.getElementById('stl-viewer');
    const container = canvas.parentElement;
    
    // Zatrzymaj poprzednią pętlę renderowania jeśli istniała
    if (window._stlAnimId) {
      cancelAnimationFrame(window._stlAnimId);
      window._stlAnimId = null;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0b0d); // Obsydianowe tło podglądu 3D

    const width = container.clientWidth || container.offsetWidth || 800;
    const height = 380;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100000);
    viewerCamera = camera;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;

    // Kompleksowe oświetlenie 360° (model jest zawsze widoczny z każdej strony)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x334155, 0.75);
    scene.add(hemiLight);

    // Buduj geometrię z trójkątów
    const geometry = new THREE.BufferGeometry();
    const vertices = new Float32Array(modelData.triangles.length * 9);
    const normals = new Float32Array(modelData.triangles.length * 9);

    for (let i = 0; i < modelData.triangles.length; i++) {
      const tri = modelData.triangles[i];
      const offset = i * 9;
      
      vertices[offset]     = tri.v1.x; vertices[offset + 1] = tri.v1.y; vertices[offset + 2] = tri.v1.z;
      vertices[offset + 3] = tri.v2.x; vertices[offset + 4] = tri.v2.y; vertices[offset + 5] = tri.v2.z;
      vertices[offset + 6] = tri.v3.x; vertices[offset + 7] = tri.v3.y; vertices[offset + 8] = tri.v3.z;

      normals[offset]     = tri.normal.x; normals[offset + 1] = tri.normal.y; normals[offset + 2] = tri.normal.z;
      normals[offset + 3] = tri.normal.x; normals[offset + 4] = tri.normal.y; normals[offset + 5] = tri.normal.z;
      normals[offset + 6] = tri.normal.x; normals[offset + 7] = tri.normal.y; normals[offset + 8] = tri.normal.z;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    
    // Oblicz gładkie wektory normalne dla idealnego cieniowania
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();

    // Materiał z DoubleSide (widoczny nawet przy odwróconych ściankach STL)
    const material = new THREE.MeshStandardMaterial({
      color: 0xe5c76b, // Szampańskie złoto jako domyślny kontrastowy kolor
      roughness: 0.3,
      metalness: 0.25,
      side: THREE.DoubleSide
    });
    modelMeshMaterial = material;

    const mesh = new THREE.Mesh(geometry, material);
    
    // Wycentruj model i ustaw na siatce stołu roboczego
    const size = new THREE.Vector3();
    geometry.boundingBox.getSize(size);
    const center = new THREE.Vector3();
    geometry.boundingBox.getCenter(center);
    mesh.position.sub(center);
    mesh.position.y += size.y / 2;

    const maxDim = Math.max(size.x, size.y, size.z) || 50;

    // Dostosuj zakres widzenia kamery
    camera.near = Math.max(0.1, maxDim / 100);
    camera.far = Math.max(2000, maxDim * 50);
    camera.position.set(maxDim * 1.5, maxDim * 1.3, maxDim * 1.5);
    camera.lookAt(0, size.y / 2, 0);
    camera.updateProjectionMatrix();
    defaultCameraPosition = camera.position.clone();

    // Dodaj dynamiczne światła kierunkowe dopasowane do skali modelu
    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.85);
    dirLight1.position.set(maxDim * 3, maxDim * 4, maxDim * 3);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x90caf9, 0.5);
    dirLight2.position.set(-maxDim * 3, maxDim * 2, -maxDim * 3);
    scene.add(dirLight2);

    // Stół roboczy drukarki 3D (złota siatka)
    const gridHelper = new THREE.GridHelper(maxDim * 2.5, 20, 0xd4af37, 0x2c271d);
    gridHelper.position.y = 0;
    scene.add(gridHelper);

    // Grupa obrotu
    const rotationGroup = new THREE.Group();
    rotationGroup.add(mesh);
    scene.add(rotationGroup);
    viewerControlsGroup = rotationGroup;

    // Obracanie myszką
    let isDragging = false;
    let isPanning = false;
    let previousMousePosition = { x: 0, y: 0 };

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) isDragging = true;
      if (e.button === 2) isPanning = true;
      previousMousePosition = { x: e.clientX, y: e.clientY };
    });

    canvas.addEventListener('mousemove', (e) => {
      const deltaMove = {
        x: e.clientX - previousMousePosition.x,
        y: e.clientY - previousMousePosition.y
      };

      if (isDragging) {
        rotationGroup.rotation.y += deltaMove.x * 0.01;
        rotationGroup.rotation.x += deltaMove.y * 0.01;
      } else if (isPanning) {
        camera.position.x -= deltaMove.x * (maxDim / 300);
        camera.position.y += deltaMove.y * (maxDim / 300);
      }

      previousMousePosition = { x: e.clientX, y: e.clientY };
    });

    canvas.addEventListener('mouseup', () => { isDragging = false; isPanning = false; });
    canvas.addEventListener('mouseleave', () => { isDragging = false; isPanning = false; });

    // Zoom scroll
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 1.08 : 0.92;
      camera.position.multiplyScalar(factor);
    }, { passive: false });

    // Przycisk resetu kamery (#3 User control)
    document.getElementById('btn-reset-camera')?.addEventListener('click', () => {
      if (viewerCamera && defaultCameraPosition && viewerControlsGroup) {
        viewerCamera.position.copy(defaultCameraPosition);
        viewerCamera.lookAt(0, size.y / 2, 0);
        viewerControlsGroup.rotation.set(0, 0, 0);
        showToast('Wycentrowano widok modelu', 'info');
      }
    });

    // Pętla animacji z unikalnym ID
    function animate() {
      window._stlAnimId = requestAnimationFrame(animate);
      renderer.render(scene, camera);
    }
    animate();

    // Responsywność
    window.addEventListener('resize', () => {
      const newWidth = container.clientWidth || container.offsetWidth || 800;
      camera.aspect = newWidth / height;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, height);
    });
  }

  // === Opcje wydruku i presety (#7 Efficiency & WCAG 2.1 keyboard/radio) ===
  function bindRadioActivation(el, handler) {
    el.addEventListener('click', handler);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handler();
      }
    });
  }

  function initOptions() {
    // Infill
    document.querySelectorAll('#infill-options .option-card').forEach(card => {
      bindRadioActivation(card, () => {
        document.querySelectorAll('#infill-options .option-card').forEach(c => {
          c.classList.remove('selected');
          c.setAttribute('aria-checked', 'false');
        });
        card.classList.add('selected');
        card.setAttribute('aria-checked', 'true');
        state.infill = parseInt(card.dataset.infill);
        updatePrice();
      });
    });

    // Material
    document.querySelectorAll('#material-options .option-card').forEach(card => {
      bindRadioActivation(card, () => {
        document.querySelectorAll('#material-options .option-card').forEach(c => {
          c.classList.remove('selected');
          c.setAttribute('aria-checked', 'false');
        });
        card.classList.add('selected');
        card.setAttribute('aria-checked', 'true');
        state.material = card.dataset.material;
        state.materialDensity = parseFloat(card.dataset.density);
        updatePrice();
      });
    });

    // Color z natychmiastowym odzwierciedleniem na 3D (#2 Match system with real world)
    document.querySelectorAll('#color-options .color-item').forEach(item => {
      bindRadioActivation(item, () => {
        document.querySelectorAll('#color-options .color-item').forEach(i => i.setAttribute('aria-checked', 'false'));
        document.querySelectorAll('#color-options .color-option').forEach(o => o.classList.remove('selected'));
        item.setAttribute('aria-checked', 'true');
        const opt = item.querySelector('.color-option');
        if (opt) opt.classList.add('selected');
        state.color = item.dataset.color;
        
        // Zmień kolor modelu 3D
        const hex = item.dataset.hex;
        if (modelMeshMaterial && hex) {
          modelMeshMaterial.color.set(hex);
        }
        updateMiniSummary();
      });
    });

    // Layer height
    document.querySelectorAll('#layer-options .option-card').forEach(card => {
      bindRadioActivation(card, () => {
        document.querySelectorAll('#layer-options .option-card').forEach(c => {
          c.classList.remove('selected');
          c.setAttribute('aria-checked', 'false');
        });
        card.classList.add('selected');
        card.setAttribute('aria-checked', 'true');
        state.layerHeight = parseFloat(card.dataset.layer);
        updateMiniSummary();
      });
    });

    // Preset zalecanych parametrów (#7 Flexibility and efficiency of use)
    document.getElementById('btn-apply-defaults')?.addEventListener('click', () => {
      document.querySelectorAll('#infill-options .option-card').forEach(c => { c.classList.remove('selected'); c.setAttribute('aria-checked', 'false'); });
      const defInfill = document.querySelector('#infill-options .option-card[data-infill="20"]');
      if (defInfill) { defInfill.classList.add('selected'); defInfill.setAttribute('aria-checked', 'true'); }
      state.infill = 20;

      document.querySelectorAll('#material-options .option-card').forEach(c => { c.classList.remove('selected'); c.setAttribute('aria-checked', 'false'); });
      const defMat = document.querySelector('#material-options .option-card[data-material="PLA"]');
      if (defMat) { defMat.classList.add('selected'); defMat.setAttribute('aria-checked', 'true'); }
      state.material = 'PLA';
      state.materialDensity = 1.24;

      document.querySelectorAll('#layer-options .option-card').forEach(c => { c.classList.remove('selected'); c.setAttribute('aria-checked', 'false'); });
      const defLayer = document.querySelector('#layer-options .option-card[data-layer="0.2"]');
      if (defLayer) { defLayer.classList.add('selected'); defLayer.setAttribute('aria-checked', 'true'); }
      state.layerHeight = 0.2;

      updatePrice();
      showToast('Zastosowano zalecane ustawienia (PLA, 20% infill, 0.2 mm)', 'success');
    });
  }

  // === Aktualizacja ceny i podsumowań (#6 Recognition rather than recall) ===
  function updatePrice() {
    if (!state.modelData) return;

    const materialPricePer100g = (state.config?.materialPrices && state.config.materialPrices[state.material]) 
      || state.config?.pricePer100g 
      || 100.00;
    const shippingCost = state.config?.shippingCost || 16.00;

    state.estimatedWeight = STLParser.estimateWeight(
      state.modelData.volume_cm3,
      state.infill,
      state.materialDensity,
      0.8, // 2 obrysy dla dyszy 0.4
      state.modelData.surfaceArea_cm2
    );

    const pricing = STLParser.calculatePrice(state.estimatedWeight, materialPricePer100g, shippingCost);
    
    // Minimalna waga i cena
    if (state.estimatedWeight < 1) state.estimatedWeight = 1;
    if (pricing.materialCost < 1.00) pricing.materialCost = 1.00;
    pricing.totalCost = pricing.materialCost + pricing.shippingCost;

    state.materialCost = pricing.materialCost;
    state.shippingCost = pricing.shippingCost;
    state.totalCost = pricing.totalCost;

    // Aktualizuj UI
    document.getElementById('est-weight').textContent = state.estimatedWeight.toFixed(1) + ' g';
    const rateElem = document.getElementById('material-rate-label');
    if (rateElem) {
      rateElem.textContent = `(${materialPricePer100g.toFixed(2)} zł / 100g - ${state.material})`;
    }
    document.getElementById('est-material-cost').textContent = pricing.materialCost.toFixed(2) + ' zł';
    document.getElementById('est-shipping').textContent = pricing.shippingCost.toFixed(2) + ' zł';
    document.getElementById('est-total').textContent = pricing.totalCost.toFixed(2) + ' zł';

    updateMiniSummary();
  }

  function updateMiniSummary() {
    if (state.file) {
      const nameElem = document.getElementById('mini-filename');
      const nameElem3 = document.getElementById('mini-filename-step3');
      if (nameElem) nameElem.textContent = state.file.name;
      if (nameElem3) nameElem3.textContent = state.file.name;
    }
    if (state.modelData) {
      const d = state.modelData.dimensions;
      const dimStr = `${d.x.toFixed(0)}×${d.y.toFixed(0)}×${d.z.toFixed(0)} mm`;
      const dimElem = document.getElementById('mini-dimensions');
      const weightElem = document.getElementById('mini-weight');
      if (dimElem) dimElem.textContent = dimStr;
      if (weightElem) weightElem.textContent = `${state.estimatedWeight.toFixed(1)} g`;
    }
    const priceStr = `${state.totalCost.toFixed(2)} zł`;
    const priceElem = document.getElementById('mini-price');
    const priceElem3 = document.getElementById('mini-price-step3');
    const optElem3 = document.getElementById('mini-options-step3');

    if (priceElem) priceElem.textContent = priceStr;
    if (priceElem3) priceElem3.textContent = priceStr;
    if (optElem3) {
      optElem3.textContent = `${state.material} (${state.color}), ${state.infill}% infill, warstwa ${state.layerHeight}mm`;
    }
  }

  // === Walidacja pól formularza (#5 Error Prevention & WCAG 3.3.1) ===
  function validateField(field) {
    if (field === 'name') {
      const el = document.getElementById('customer-name');
      const err = document.getElementById('err-customer-name');
      const valid = el.value.trim().length >= 3;
      el.classList.toggle('input-error', !valid);
      el.setAttribute('aria-invalid', String(!valid));
      err.classList.toggle('visible', !valid);
      return valid;
    }
    if (field === 'email') {
      const el = document.getElementById('customer-email');
      const err = document.getElementById('err-customer-email');
      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim());
      el.classList.toggle('input-error', !valid);
      el.setAttribute('aria-invalid', String(!valid));
      err.classList.toggle('visible', !valid);
      return valid;
    }
    if (field === 'phone') {
      const el = document.getElementById('customer-phone');
      const err = document.getElementById('err-customer-phone');
      const val = el.value.trim();
      const valid = val.length === 0 || /^[+0-9\s-]{9,15}$/.test(val);
      el.classList.toggle('input-error', !valid);
      el.setAttribute('aria-invalid', String(!valid));
      err.classList.toggle('visible', !valid);
      return valid;
    }
    if (field === 'locker') {
      const err = document.getElementById('err-inpost-locker');
      const valid = Boolean(state.inpostLockerId);
      err.classList.toggle('visible', !valid);
      return valid;
    }
    return true;
  }

  // === Nawigacja między krokami (#1 Visibility, #3 User Freedom) ===
  function initNavigation() {
    // Bezpośrednie klikanie w kroki na pasku postępu
    document.querySelectorAll('#steps-nav .step').forEach(stepElem => {
      stepElem.addEventListener('click', () => {
        const targetStep = parseInt(stepElem.dataset.step);
        if (targetStep <= state.maxReachedStep) {
          goToStep(targetStep);
        } else {
          showToast('Najpierw ukończ bieżący krok, aby odblokować ten etap.', 'info');
        }
      });
    });

    // Step 1 → 2
    document.getElementById('btn-to-step2').addEventListener('click', () => {
      if (!state.file) {
        showToast('Proszę najpierw przesłać plik modelu 3D.', 'warning');
        return;
      }
      state.maxReachedStep = Math.max(state.maxReachedStep, 2);
      goToStep(2);
    });

    // Step 2 → 1
    document.getElementById('btn-back-to-1').addEventListener('click', () => goToStep(1));

    // Step 2 → 3
    document.getElementById('btn-to-step3').addEventListener('click', () => {
      state.maxReachedStep = Math.max(state.maxReachedStep, 3);
      goToStep(3);
    });

    // Step 3 → 2
    document.getElementById('btn-back-to-2').addEventListener('click', () => goToStep(2));

    // Live walidacja pól w Step 3
    document.getElementById('customer-name')?.addEventListener('input', () => validateField('name'));
    document.getElementById('customer-email')?.addEventListener('input', () => validateField('email'));
    document.getElementById('customer-phone')?.addEventListener('input', () => validateField('phone'));

    // Step 3 → 4
    document.getElementById('btn-to-step4').addEventListener('click', () => {
      const vName = validateField('name');
      const vEmail = validateField('email');
      const vPhone = validateField('phone');
      const vLocker = validateField('locker');

      if (!vName || !vEmail || !vPhone || !vLocker) {
        showToast('Proszę poprawić zaznaczone pola przed przejściem dalej.', 'warning');
        return;
      }

      state.customerName = document.getElementById('customer-name').value.trim();
      state.customerEmail = document.getElementById('customer-email').value.trim();
      state.customerPhone = document.getElementById('customer-phone').value.trim();
      state.notes = document.getElementById('order-notes').value.trim();

      state.maxReachedStep = Math.max(state.maxReachedStep, 4);
      fillSummary();
      goToStep(4);
    });

    // Step 4 → 3
    document.getElementById('btn-back-to-3').addEventListener('click', () => goToStep(3));

    // Płatność
    document.getElementById('btn-pay').addEventListener('click', submitOrder);
  }

  function goToStep(step) {
    state.currentStep = step;
    
    // Ukryj wszystkie sekcje
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById(`section-${step}`).classList.add('active');
    
    // Aktualizuj kroki + aria-current="step" (WCAG 4.1.2)
    document.querySelectorAll('.step').forEach(s => {
      const stepNum = parseInt(s.dataset.step);
      s.classList.remove('active', 'completed');
      s.removeAttribute('aria-current');
      if (stepNum === step) {
        s.classList.add('active');
        s.setAttribute('aria-current', 'step');
      }
      if (stepNum < step) s.classList.add('completed');
    });

    // Aktualizuj breadcrumbs
    const stepLabels = {
      1: 'Prześlij model',
      2: 'Opcje wydruku',
      3: 'Dane i Paczkomat',
      4: 'Podsumowanie'
    };
    const bcStep = document.getElementById('breadcrumb-step');
    if (bcStep && stepLabels[step]) {
      bcStep.textContent = stepLabels[step];
    }

    updateMiniSummary();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function showSection(name) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById(`section-${name}`).classList.add('active');
    document.querySelector('.steps').style.display = 'none';
  }

  // === Wypełnij podsumowanie (#1 Status & #6 Recognition) ===
  function fillSummary() {
    document.getElementById('sum-file').textContent = state.file.name;
    document.getElementById('sum-material').textContent = `${state.material} / ${state.color}`;
    document.getElementById('sum-infill').textContent = `${state.infill}%`;
    document.getElementById('sum-layer').textContent = `${state.layerHeight} mm`;
    
    if (state.modelData) {
      const d = state.modelData.dimensions;
      document.getElementById('sum-dimensions').textContent = 
        `${d.x.toFixed(1)} × ${d.y.toFixed(1)} × ${d.z.toFixed(1)} mm`;
      document.getElementById('sum-weight').textContent = state.estimatedWeight.toFixed(1) + ' g';
    }
    
    document.getElementById('sum-customer').textContent = state.customerName;
    document.getElementById('sum-email').textContent = state.customerEmail;
    document.getElementById('sum-locker').textContent = 
      `${state.inpostLockerName} - ${state.inpostLockerAddress}`;
    
    document.getElementById('sum-material-cost').textContent = state.materialCost.toFixed(2) + ' zł';
    document.getElementById('sum-shipping').textContent = state.shippingCost.toFixed(2) + ' zł';
    document.getElementById('sum-total').textContent = state.totalCost.toFixed(2) + ' zł';
  }

  // === InPost GeoWidget ===
  function initInPost() {
    // Ustaw globalny callback dla InPost
    window.onInpostPointSelected = function(point) {
      state.inpostLockerId = point.name;
      state.inpostLockerName = point.name;
      state.inpostLockerAddress = `${point.address.line1}, ${point.address.line2}`;
      
      document.getElementById('locker-name').textContent = point.name;
      document.getElementById('locker-address').textContent = state.inpostLockerAddress;
      document.getElementById('selected-locker').classList.add('visible');
      validateField('locker');
      showToast(`Wybrano Paczkomat: ${point.name}`, 'success');
    };

    // Inicjalizacja widgetu
    const initWidget = () => {
      const container = document.getElementById('inpost-map');
      const token = state.config?.inpostToken || '';
      
      if (token && token !== 'TWOJ_TOKEN_INPOST') {
        loadCssOnce('https://geowidget.inpost.pl/inpost-geowidget.css');
        loadScriptOnce('https://geowidget.inpost.pl/inpost-geowidget.js').catch(() => {});
        container.innerHTML = `
          <inpost-geowidget 
            onpoint="onInpostPointSelected" 
            token="${token}" 
            language="pl" 
            config="parcelCollect">
          </inpost-geowidget>
        `;
      } else {
        // Fallback - ręczny input paczkomatu
        container.innerHTML = `
          <div style="padding: 24px; background: var(--md-sys-color-surface-container-low); border-radius: 16px;">
            <p style="color: var(--gray-600); margin-bottom: 12px; font-size: 0.9rem;">
              Wyszukaj i wskaż swój Paczkomat InPost:
            </p>
            <div class="form-group">
              <label class="form-label">Nazwa / Kod Paczkomatu (np. WAW123M) <span class="required">*</span></label>
              <input type="text" class="form-input" id="manual-locker-id" 
                     placeholder="np. KRA01M lub WAW04A" style="margin-bottom: 10px;">
              <label class="form-label">Ulica i miasto Paczkomatu</label>
              <input type="text" class="form-input" id="manual-locker-address" 
                     placeholder="np. ul. Floriańska 12, Kraków">
              <button class="btn btn-primary" style="margin-top: 12px;" id="btn-set-locker">
                ✓ Zatwierdź Paczkomat
              </button>
            </div>
          </div>
        `;
        
        document.getElementById('btn-set-locker')?.addEventListener('click', () => {
          const lockerId = document.getElementById('manual-locker-id').value.trim();
          const lockerAddr = document.getElementById('manual-locker-address').value.trim();
          if (!lockerId) {
            showToast('Podaj kod paczkomatu (np. KRA01M)', 'warning');
            return;
          }
          state.inpostLockerId = lockerId;
          state.inpostLockerName = lockerId;
          state.inpostLockerAddress = lockerAddr || lockerId;
          
          document.getElementById('locker-name').textContent = lockerId;
          document.getElementById('locker-address').textContent = lockerAddr || '';
          document.getElementById('selected-locker').classList.add('visible');
          validateField('locker');
          showToast(`Paczkomat ${lockerId} został wybrany`, 'success');
        });
      }
    };

    const waitForConfig = setInterval(() => {
      if (state.config !== null) {
        clearInterval(waitForConfig);
        initWidget();
      }
    }, 100);
  }

  // === FAQ Accordion (#10 Help and Documentation) ===
  function initFAQ() {
    const toggle = (q, forceOpen) => {
      const item = q.closest('.faq-item');
      if (!item) return;
      const open = forceOpen === undefined ? !item.classList.contains('open') : forceOpen;
      item.classList.toggle('open', open);
      q.setAttribute('aria-expanded', String(open));
    };
    document.querySelectorAll('.faq-item .faq-question').forEach(q => {
      q.addEventListener('click', () => toggle(q));
    });
    // Linki wewnętrzne (#faq-...) otwierają wskazane pytanie
    const openFromHash = () => {
      const el = location.hash && document.querySelector(location.hash + '.faq-item');
      if (el) toggle(el.querySelector('.faq-question'), true);
    };
    window.addEventListener('hashchange', openFromHash);
    openFromHash();
  }

  // === Złóż zamówienie i zapłać ===
  async function submitOrder() {
    const payBtn = document.getElementById('btn-pay');
    payBtn.disabled = true;
    payBtn.innerHTML = '<span class="spinner"></span> Przekierowywanie do płatności...';
    showLoading('Tworzenie bezpiecznej sesji płatności...');

    try {
      // 1. Utwórz zamówienie z plikiem
      const formData = new FormData();
      formData.append('model', state.file);
      formData.append('customer_name', state.customerName);
      formData.append('customer_email', state.customerEmail);
      formData.append('customer_phone', state.customerPhone);
      formData.append('notes', state.notes);
      formData.append('model_volume_cm3', state.modelData?.volume_cm3 || 0);
      formData.append('estimated_weight_g', state.estimatedWeight);
      formData.append('infill_percent', state.infill);
      formData.append('material', state.material);
      formData.append('color', state.color);
      formData.append('layer_height', state.layerHeight);
      formData.append('material_cost', state.materialCost);
      formData.append('shipping_cost', state.shippingCost);
      formData.append('total_cost', state.totalCost);
      formData.append('inpost_locker_id', state.inpostLockerId);
      formData.append('inpost_locker_name', state.inpostLockerName);
      formData.append('inpost_locker_address', state.inpostLockerAddress);

      const orderRes = await fetch('/api/orders', {
        method: 'POST',
        body: formData
      });

      if (!orderRes.ok) {
        const err = await orderRes.json();
        throw new Error(err.error || 'Błąd tworzenia zamówienia');
      }

      const orderData = await orderRes.json();
      state.orderId = orderData.orderId;

      // 2. Utwórz sesję płatności Stripe
      const payRes = await fetch('/api/payment/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: state.orderId })
      });

      if (!payRes.ok) {
        const err = await payRes.json();
        if (err.error && err.error.includes('API key')) {
          hideLoading();
          showSection('success');
          document.getElementById('success-order-id').innerHTML = 
            `Numer zamówienia: <strong>${state.orderId}</strong><br>
             <small style="color: var(--gray-500);">Zamówienie zostało zapisane. Skontaktujemy się z Tobą w sprawie płatności.</small>`;
          return;
        }
        throw new Error(err.error || 'Błąd płatności');
      }

      const payData = await payRes.json();
      
      // 3. Przekieruj do Stripe Checkout
      if (payData.url) {
        window.location.href = payData.url;
      } else {
        if (typeof Stripe === 'undefined') {
          await loadScriptOnce('https://js.stripe.com/v3/');
        }
        const stripe = Stripe(state.config.stripePublishableKey);
        await stripe.redirectToCheckout({ sessionId: payData.sessionId });
      }

    } catch (error) {
      console.error('Błąd:', error);
      showToast('Wystąpił błąd: ' + error.message, 'error');
      payBtn.disabled = false;
      payBtn.innerHTML = '🔒 Zapłać i zamów';
      hideLoading();
    }
  }

  // === Powiadomienia Toast (#9 Error diagnostics & user feedback) ===
  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : type === 'warning' ? '⚠️' : 'ℹ️';
    toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
    
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 4500);
  }

  // === Utilities ===
  function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  }

  function showLoading(text) {
    document.getElementById('loading-text').textContent = text || 'Przetwarzanie...';
    document.getElementById('loading-overlay').classList.add('visible');
  }

  function hideLoading() {
    document.getElementById('loading-overlay').classList.remove('visible');
  }

})();
