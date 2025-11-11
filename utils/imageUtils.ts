/**
 * Comprime uma imagem no lado do cliente antes do upload.
 * @param file O arquivo de imagem a ser comprimido.
 * @param maxWidth A largura máxima da imagem. A altura será dimensionada proporcionalmente.
 * @param quality A qualidade da imagem de saída (0 a 1).
 * @returns Uma promessa que resolve para um objeto contendo a string base64 e o tipo MIME da imagem comprimida.
 */
export const compressImage = (
    file: File,
    maxWidth: number = 1024,
    quality: number = 0.85
): Promise<{ base64: string; mimeType: string }> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target?.result as string;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let { width, height } = img;

                if (width > maxWidth) {
                    height = (maxWidth / width) * height;
                    width = maxWidth;
                }

                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    return reject(new Error('Não foi possível obter o contexto do canvas.'));
                }

                ctx.drawImage(img, 0, 0, width, height);
                
                // Converte para JPEG para melhor compressão em fotos
                const mimeType = 'image/jpeg';
                const dataUrl = canvas.toDataURL(mimeType, quality);

                resolve({
                    base64: dataUrl.split(',')[1],
                    mimeType,
                });
            };
            img.onerror = (error) => {
                reject(error);
            };
        };
        reader.onerror = (error) => {
            reject(error);
        };
    });
};
