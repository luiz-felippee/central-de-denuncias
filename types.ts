

export enum TimeOfDay {
    MORNING = 'Manã',
    NOON = 'Meio-dia',
    AFTERNOON = 'Fim de Tarde',
    SUNSET = 'Pôr do Sol',
    TWILIGHT = 'Crepúsculo',
    NIGHT = 'Noite',
    RAINY = 'Chuvoso',
    CUSTOM = 'Personalizado'
}

export enum OutputQuality {
    LOW = 'Baixa',
    MEDIUM = 'Média',
    HIGH = 'Alta'
}

export type LoadingStep = 'optimizing' | 'generating' | null;

export interface GenerationState {
    loadingStep: LoadingStep;
    error: string | null;
    resultImage: string | null;
}
