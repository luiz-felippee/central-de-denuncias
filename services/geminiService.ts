import { GoogleGenAI, Modality } from "@google/genai";
import { TimeOfDay, OutputQuality } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const transformImageTime = async (
    imageBase64: string,
    mimeType: string,
    timeOfDay: TimeOfDay,
    customPrompt?: string,
    quality: OutputQuality = OutputQuality.MEDIUM,
    overrideTime?: string,
    overrideDate?: string
): Promise<string> => {
    try {
        // Clean base64 string if it contains data URI prefix
        const cleanBase64 = imageBase64.split(',')[1] || imageBase64;

        const targetTimeDescription = timeOfDay === TimeOfDay.CUSTOM && customPrompt 
            ? customPrompt 
            : timeOfDay;

        let qualityInstruction = "";
        switch (quality) {
            case OutputQuality.LOW:
                qualityInstruction = "Priorize a velocidade de geração em detrimento de detalhes finos; qualidade de rascunho aceitável.";
                break;
            case OutputQuality.HIGH:
                qualityInstruction = "Gere em altíssima qualidade visual premium. Preserve e aprimore o máximo de detalhes finos, texturas e nitidez possível.";
                break;
            default: // MEDIUM
                qualityInstruction = "Mantenha uma qualidade padrão de alta definição com bom equilíbrio de detalhes.";
                break;
        }

        let textOverrideInstruction = "";
        if (overrideTime || overrideDate) {
            textOverrideInstruction = "\nINSTRUÇÕES CRÍTICAS DE SUBSTITUIÇÃO DE TEXTO:\n";
            if (overrideTime) {
                textOverrideInstruction += `- VOCÊ DEVE SUBSTITUIR qualquer horário numérico visível na imagem por EXATAMENTE "${overrideTime}". Mantenha a mesma fonte, cor, posição e estilo do carimbo de hora original.\n`;
            }
            if (overrideDate) {
                 textOverrideInstruction += `- VOCÊ DEVE SUBSTITUIR qualquer data visível na imagem por EXATAMENTE "${overrideDate}". Mantenha a mesma fonte, cor, posição e estilo do carimbo de data original.\n`;
            }
        } else {
            // Fallback default instruction if no specific override is given but time changed
            textOverrideInstruction = `\n- Se houver um carimbo de data/hora (timestamp) ou relógio visível, ATUALIZE O TEXTO com precisão para refletir coerentemente o novo horário (${targetTimeDescription}), mantendo o estilo original.`;
        }

        const prompt = `Modifique com precisão esta imagem para refletir o horário do dia: ${targetTimeDescription}.
        1. Ajuste a iluminação, sombras, temperatura de cor, céu (se visível) e atmosfera geral de forma realista para este horário específico.
        2. ${textOverrideInstruction}
        3. Preserve a composição original, layout da rua, edifícios, pessoas e objetos principais exatamente como estão; altere apenas o contexto de iluminação ambiental e os textos solicitados.
        4. Para cenários noturnos ou escuros, garanta que fontes de luz artificial realistas (como postes de luz ou janelas) estejam ativas, se apropriado.
        5. ${qualityInstruction}`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [
                    {
                        inlineData: {
                            data: cleanBase64,
                            mimeType: mimeType,
                        },
                    },
                    {
                        text: prompt,
                    },
                ],
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        const part = response.candidates?.[0]?.content?.parts?.[0];
        if (part && part.inlineData && part.inlineData.data) {
            return `data:image/png;base64,${part.inlineData.data}`;
        }

        throw new Error("Nenhum dado de imagem recebido da IA. O conteúdo pode ter sido bloqueado por políticas de segurança.");

    } catch (error) {
        console.error("Gemini API Error (transformImageTime):", error);
        if (error instanceof Error) {
            throw new Error(`Falha ao transformar imagem: ${error.message}`);
        }
        throw new Error("Ocorreu um erro desconhecido ao transformar a imagem.");
    }
};

export const generateImage = async ({ prompt }: { prompt: string }): Promise<string> => {
    try {
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: prompt,
            config: {
                numberOfImages: 1,
                outputMimeType: 'image/png',
                aspectRatio: '1:1',
            },
        });

        if (response.generatedImages && response.generatedImages.length > 0) {
            const base64ImageBytes = response.generatedImages[0].image.imageBytes;
            return `data:image/png;base64,${base64ImageBytes}`;
        }

        throw new Error("Nenhuma imagem foi gerada. O conteúdo pode ter sido bloqueado por políticas de segurança.");

    } catch (error) {
        console.error("Gemini API Error (generateImage):", error);
        if (error instanceof Error) {
            throw new Error(`Falha ao gerar imagem: ${error.message}`);
        }
        throw new Error("Ocorreu um erro desconhecido ao gerar a imagem.");
    }
};