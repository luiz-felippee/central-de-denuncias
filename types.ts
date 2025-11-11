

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

export interface Complaint {
    id: string;
    userId: string;
    servidor: string;
    protocolo: string;
    orgao: string;
    dataDenuncia: string;
    horaDenuncia: string;
    urgency: string;
    address: string;
    description: string;
    conclusao: string;
    conclusaoStatus: string;
    scheduledFor?: string; // ISO string for scheduled time
    notificationSent?: boolean;
}

export interface User {
    id: string;
    name: string;
    identifier: string; // For email or phone number
    password: string;
}