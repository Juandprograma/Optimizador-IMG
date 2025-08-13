document.addEventListener('DOMContentLoaded', () => {
    const uploadArea = document.getElementById('upload-area');
    const fileInput = document.getElementById('file-input');
    const uploadButton = document.getElementById('upload-button');
    const previewArea = document.getElementById('preview-area');
    const imagePreviewsContainer = document.getElementById('image-previews-container');
    const convertButton = document.getElementById('convert-button');
    const downloadArea = document.getElementById('download-area');
    const downloadButton = document.getElementById('download-button');
    const resetButton = document.getElementById('reset-button');
    const loadingOverlay = document.getElementById('loading-overlay');
    
    let originalFiles = [];
    let webpBlobs = [];

    function showLoading() {
        loadingOverlay.style.display = 'flex';
    }

    function hideLoading() {
        loadingOverlay.style.display = 'none';
    }
    
    function showPreview() {
        uploadArea.style.display = 'none';
        previewArea.style.display = 'block';
        downloadArea.style.display = 'none';
    }

    function showDownload() {
        previewArea.style.display = 'none';
        downloadArea.style.display = 'block';
        
        if (webpBlobs.length === 1) {
            downloadButton.textContent = 'Descargar WebP';
        } else {
            downloadButton.textContent = 'Descargar todos (.zip)';
        }
    }
    
    function handleFiles(files) {
        console.log('Archivos recibidos:', files);
        if (files.length === 0) {
            console.log('No se seleccionaron archivos.');
            return;
        }

        if (files.length > 10) {
            alert('Puedes subir un máximo de 10 imágenes a la vez.');
            return;
        }

        // Filtramos para aceptar archivos JPG y PNG
        originalFiles = Array.from(files).filter(file => 
            file.type === 'image/jpeg' || file.type === 'image/png'
        );
        
        if (originalFiles.length === 0) {
            alert('Por favor, sube solo archivos JPG o PNG.');
            return;
        }
        
        console.log('Archivos JPG/PNG válidos:', originalFiles);

        imagePreviewsContainer.innerHTML = '<h2>Vista Previa</h2>';
        originalFiles.forEach(file => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = document.createElement('img');
                img.src = e.target.result;
                img.alt = `Vista previa de ${file.name}`;
                img.classList.add('image-preview-thumbnail');
                imagePreviewsContainer.appendChild(img);
            };
            reader.readAsDataURL(file);
        });

        showPreview();
    }

    uploadButton.addEventListener('click', () => {
        fileInput.click();
    });

    fileInput.addEventListener('change', (e) => {
        const files = e.target.files;
        handleFiles(files);
    });

    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragover');
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        const files = e.dataTransfer.files;
        handleFiles(files);
    });

    convertButton.addEventListener('click', async () => {
        if (originalFiles.length === 0) {
            alert('No hay imágenes para convertir.');
            return;
        }

        showLoading();

        webpBlobs = [];
        const conversions = originalFiles.map(file => convertImageToWebP(file));
        const convertedBlobs = await Promise.all(conversions);
        
        webpBlobs = convertedBlobs.filter(blob => blob !== null);
        
        hideLoading();

        if (webpBlobs.length > 0) {
            showDownload();
        } else {
            alert('Error al convertir una o más imágenes.');
        }
    });

    function convertImageToWebP(file) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.width;
                    canvas.height = img.height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0);

                    canvas.toBlob((blob) => {
                        resolve({ name: file.name, blob });
                    }, 'image/webp', 0.8);
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
    }

    downloadButton.addEventListener('click', async () => {
        if (webpBlobs.length === 0) return;

        if (webpBlobs.length === 1) {
            const item = webpBlobs[0];
            const url = URL.createObjectURL(item.blob);
            const a = document.createElement('a');
            a.href = url;
            const originalName = item.name.split('.')[0];
            a.download = `${originalName}.webp`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } else {
            const zip = new JSZip();
            webpBlobs.forEach(item => {
                const originalName = item.name.split('.')[0];
                zip.file(`${originalName}.webp`, item.blob);
            });
            
            const zipBlob = await zip.generateAsync({ type: 'blob' });
            
            const url = URL.createObjectURL(zipBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'imagenes_convertidas.zip';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }
    });

    resetButton.addEventListener('click', () => {
        uploadArea.style.display = 'block';
        previewArea.style.display = 'none';
        downloadArea.style.display = 'none';
        fileInput.value = '';
        originalFiles = [];
        webpBlobs = [];
        imagePreviewsContainer.innerHTML = '';
    });
});