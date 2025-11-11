



import React, { useState, useCallback, useRef, useEffect } from 'react';
import { TimeOfDay, GenerationState, OutputQuality, Complaint, User } from './types';
import { transformImageTime } from './services/geminiService';
import { TimeSelector } from './components/TimeSelector';
import { ZoomableImage } from './components/ZoomableImage';
import { ComplaintModal } from './components/ComplaintModal';
import { SentComplaintsModal } from './components/SentComplaintsModal';
import { PasswordModal } from './components/PasswordModal';
import { WelcomePanel } from './components/WelcomePanel';
import { ScheduledComplaintsModal } from './components/ScheduledComplaintsModal';
import { AuthScreen } from './components/AuthScreen';
import { SplashScreen } from './components/SplashScreen';
import { ImageGenerator } from './components/ImageGenerator';
import { compressImage } from './utils/imageUtils';
import { apiService } from './services/apiService';

const App: React.FC = () => {
    // App loading state
    const [isAppLoading, setIsAppLoading] = useState(true);
    const [isDataLoading, setIsDataLoading] = useState(true);

    // Auth State
    const [currentUser, setCurrentUser] = useState<User | null>(() => {
        try {
            const item = window.localStorage.getItem('currentUser');
            return item ? JSON.parse(item) : null;
        } catch (error) {
            return null;
        }
    });

    const [originalImage, setOriginalImage] = useState<{ src: string, file: File } | null>(null);
    const [customTimePrompt, setCustomTimePrompt] = useState('');
    
    const [genState, setGenState] = useState<GenerationState>({
        loadingStep: null,
        error: null,
        resultImage: null,
    });
    const [downloadFilename, setDownloadFilename] = useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Persistent State (Editor settings only)
    const [selectedTime, setSelectedTime] = useState<TimeOfDay | null>(() => {
        return (localStorage.getItem('selectedTime') as TimeOfDay) || null;
    });
    const [quality, setQuality] = useState<OutputQuality>(() => {
        return (localStorage.getItem('quality') as OutputQuality) || OutputQuality.MEDIUM;
    });
    const [overrideTime, setOverrideTime] = useState<string>(() => localStorage.getItem('overrideTime') || '');
    const [overrideDate, setOverrideDate] = useState<string>(() => localStorage.getItem('overrideDate') || '');
    
    // UI Toggle State
    const [showTextOverrides, setShowTextOverrides] = useState(false);
    const [isComplaintModalOpen, setIsComplaintModalOpen] = useState(false);
    const [isSentComplaintsModalOpen, setIsSentComplaintsModalOpen] = useState(false);
    const [isScheduledModalOpen, setIsScheduledModalOpen] = useState(false);
    
    // Data State (from API)
    const [sentComplaints, setSentComplaints] = useState<Complaint[]>([]);
    const [scheduledComplaints, setScheduledComplaints] = useState<Complaint[]>([]);

    // Secret mode state
    const [isUnlocked, setIsUnlocked] = useState(() => sessionStorage.getItem('isUnlocked') === 'true');
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
    const [activeTool, setActiveTool] = useState<'edit' | 'generate'>('edit');
    
    // Notification State
    const [notificationPermission, setNotificationPermission] = useState(Notification.permission);


    // Splash screen timer
    useEffect(() => {
        const timer = setTimeout(() => setIsAppLoading(false), 4000);
        return () => clearTimeout(timer);
    }, []);

    // Effect to persist currentUser session and fetch user-specific data
    useEffect(() => {
        const fetchDataForUser = async (user: User) => {
            setIsDataLoading(true);
            try {
                const { sent, scheduled } = await apiService.getInitialData(user.id);
                setSentComplaints(sent);
                setScheduledComplaints(scheduled);
            } catch (error) {
                console.error("Failed to fetch user data", error);
            } finally {
                setIsDataLoading(false);
            }
        };

        if (currentUser) {
            window.localStorage.setItem('currentUser', JSON.stringify(currentUser));
            fetchDataForUser(currentUser);
        } else {
            window.localStorage.removeItem('currentUser');
            setSentComplaints([]);
            setScheduledComplaints([]);
            setIsDataLoading(false);
        }
    }, [currentUser]);

    // Effects for editor settings persistence
    useEffect(() => {
        if (selectedTime) localStorage.setItem('selectedTime', selectedTime);
        else localStorage.removeItem('selectedTime');
    }, [selectedTime]);

    useEffect(() => {
        localStorage.setItem('quality', quality);
    }, [quality]);

    useEffect(() => {
        localStorage.setItem('overrideTime', overrideTime);
    }, [overrideTime]);

    useEffect(() => {
        localStorage.setItem('overrideDate', overrideDate);
    }, [overrideDate]);
    
    // Scheduling and Notification checker effect
    useEffect(() => {
        if (!currentUser) return;

        const checkInterval = setInterval(async () => {
            const now = new Date();
            const fiveMinutesFromNow = new Date(now.getTime() + 5 * 60 * 1000);

            // Create a mutable copy to process
            let complaintsToCheck = [...scheduledComplaints];
            let stateWasUpdated = false;

            for (const complaint of complaintsToCheck) {
                if (!complaint.scheduledFor) continue;
                const scheduledTime = new Date(complaint.scheduledFor);

                // 1. Check for due notifications
                if (
                    !complaint.notificationSent &&
                    scheduledTime <= fiveMinutesFromNow &&
                    scheduledTime > now &&
                    notificationPermission === 'granted'
                ) {
                    new Notification('Agendamento de Denúncia Próximo', {
                        body: `A denúncia para "${complaint.address}" será enviada em 5 minutos.`,
                        icon: '/favicon.ico' 
                    });
                    try {
                        const updatedComplaint = await apiService.markNotificationAsSent(complaint.id, currentUser.id);
                        // Update the complaint in our processing array
                        const index = complaintsToCheck.findIndex(c => c.id === updatedComplaint.id);
                        if(index !== -1) complaintsToCheck[index] = updatedComplaint;
                        stateWasUpdated = true;
                    } catch (error) {
                        console.error(`Failed to mark notification for complaint ${complaint.id}`, error);
                    }
                }

                // 2. Check for due complaints to process
                if (scheduledTime <= now) {
                    console.log(`Processing scheduled complaint: ${complaint.id}`);
                    try {
                        const processedComplaint = await apiService.processScheduledComplaint(complaint);
                        setSentComplaints(prev => [...prev, processedComplaint]);
                        // Remove from processing array
                        complaintsToCheck = complaintsToCheck.filter(c => c.id !== complaint.id);
                        stateWasUpdated = true;
                    } catch (error) {
                        console.error(`Failed to process scheduled complaint ${complaint.id}`, error);
                    }
                }
            }
            
            // Update state only if changes occurred
            if(stateWasUpdated) {
                setScheduledComplaints(complaintsToCheck);
            }

        }, 60000); // Check every minute

        return () => clearInterval(checkInterval);
    }, [scheduledComplaints, currentUser, notificationPermission]);


    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setGenState(prev => ({ ...prev, error: 'Por favor, envie um arquivo de imagem válido.' }));
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            setOriginalImage({
                src: reader.result as string,
                file: file
            });
            setGenState({ loadingStep: null, error: null, resultImage: null });
            setDownloadFilename('');
        };
        reader.readAsDataURL(file);
    };

    const handleTransform = useCallback(async () => {
        if (!originalImage || !selectedTime) return;
        if (selectedTime === TimeOfDay.CUSTOM && !customTimePrompt.trim()) {
             setGenState(prev => ({ ...prev, error: 'Por favor, descreva o horário personalizado desejado.' }));
             return;
        }

        const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/;
        if (overrideTime.trim() && !timeRegex.test(overrideTime.trim())) {
            setGenState(prev => ({ ...prev, error: 'Formato de hora inválido. Use HH:MM ou HH:MM:SS (ex: 14:30).' }));
            return;
        }

        const dateRegex = /^(0?[1-9]|[12][0-9]|3[01])\/(0?[1-9]|1[012])\/\d{4}$/;
        if (overrideDate.trim() && !dateRegex.test(overrideDate.trim())) {
            setGenState(prev => ({ ...prev, error: 'Formato de data inválido. Use DD/MM/AAAA (ex: 25/12/2025).' }));
            return;
        }

        setGenState({ loadingStep: 'optimizing', error: null, resultImage: null });
        setDownloadFilename('');

        try {
            const { base64: compressedBase64, mimeType: compressedMimeType } = await compressImage(originalImage.file);
            setGenState(prev => ({ ...prev, loadingStep: 'generating' }));

            const result = await transformImageTime(
                compressedBase64, 
                compressedMimeType, 
                selectedTime,
                customTimePrompt,
                quality,
                overrideTime.trim() || undefined,
                overrideDate.trim() || undefined
            );

            const randomNum = Math.floor(10000 + Math.random() * 90000);
            const filename = `TC_${randomNum}.png`;
            setDownloadFilename(filename);

            setGenState({ loadingStep: null, error: null, resultImage: result });
        } catch (err: any) {
            setGenState({
                loadingStep: null,
                error: err.message || "Falha ao transformar a imagem. Verifique sua conexão e tente novamente.",
                resultImage: null
            });
        }
    }, [originalImage, selectedTime, customTimePrompt, quality, overrideTime, overrideDate]);

    const handleReset = () => {
        setOriginalImage(null);
        setGenState({ loadingStep: null, error: null, resultImage: null });
        setDownloadFilename('');
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleComplaintSubmit = async (complaintData: Omit<Complaint, 'id' | 'userId' | 'scheduledFor'>) => {
        if (!currentUser) return;
        const newComplaint = await apiService.submitComplaint(complaintData, currentUser.id);
        setSentComplaints(prev => [...prev, newComplaint]);
    };
    
    const handleComplaintSchedule = async (complaintData: Omit<Complaint, 'id' | 'userId'>) => {
        if (!currentUser) return;
        const newScheduledComplaint = await apiService.scheduleComplaint(complaintData, currentUser.id);
        setScheduledComplaints(prev => [...prev, newScheduledComplaint]);
    };

    const handleCancelSchedule = async (id: string) => {
        if (!currentUser) return;
        await apiService.cancelScheduledComplaint(id, currentUser.id);
        setScheduledComplaints(prev => prev.filter(c => c.id !== id));
    };
    
    const handleRequestNotificationPermission = () => {
        if (!('Notification' in window)) {
            alert('Este navegador não suporta notificações.');
            return;
        }
        Notification.requestPermission().then(permission => {
            setNotificationPermission(permission);
        });
    };

    const handleUnlockSuccess = () => {
        sessionStorage.setItem('isUnlocked', 'true');
        setIsUnlocked(true);
        setIsPasswordModalOpen(false);
    };

    const handleLogin = (user: User) => {
        setCurrentUser(user);
    };

    const handleLogout = () => {
        setCurrentUser(null);
        setIsUnlocked(false);
        sessionStorage.removeItem('isUnlocked');
    };

    const getLoadingMessage = () => {
        switch (genState.loadingStep) {
            case 'optimizing': return 'Otimizando imagem...';
            case 'generating': return 'Processando...';
            default: return 'Processando...';
        }
    };

    if (isAppLoading) {
        return <SplashScreen />;
    }

    if (!currentUser) {
        return <AuthScreen onLogin={handleLogin} />;
    }

    if (isDataLoading) {
        return (
            <div className="h-full flex flex-col items-center justify-center bg-gray-950 text-center p-4">
                 <svg className="animate-spin h-8 w-8 text-indigo-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <p className="mt-4 text-lg text-gray-300">Carregando seus dados...</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col font-sans bg-gray-950 text-gray-100">
            {/* Header */}
            <header className="py-4 px-4 sm:px-8 border-b border-gray-800 bg-gray-950/50 backdrop-blur-md sticky top-0 z-50 flex flex-wrap items-center justify-between gap-y-4">
                <div className="flex items-center gap-2">
                    <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-indigo-400 to-sky-400 bg-clip-text text-transparent">
                        {isUnlocked ? 'EditeFotos 📷✂️' : 'Central de Denúncias 🐕‍🦺'}
                    </h1>
                     {!isUnlocked && (
                        <div 
                            onDoubleClick={() => setIsPasswordModalOpen(true)} 
                            className="cursor-pointer p-1 rounded-full hover:bg-gray-800 transition-colors" 
                            title="Acesso restrito (duplo clique)"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-600" viewBox="0 0 20 20" fill="currentColor">
                                <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                            </svg>
                        </div>
                    )}
                </div>
                
                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-end gap-x-3 sm:gap-x-4 gap-y-2">
                     <div className="hidden sm:flex items-center gap-3 text-right">
                        <span className="text-sm text-gray-400 truncate">Olá, {currentUser.name.split(' ')[0]}!</span>
                        <div className="w-px h-5 bg-gray-700"></div>
                     </div>
                     <button
                        onClick={handleRequestNotificationPermission}
                        className={`p-2 rounded-full transition-colors ${
                            notificationPermission === 'granted' ? 'bg-green-800/50 text-green-300 hover:bg-green-700/70' :
                            notificationPermission === 'denied' ? 'bg-red-800/50 text-red-300 cursor-not-allowed' :
                            'bg-gray-700/80 hover:bg-gray-600 text-white'
                        }`}
                        title={
                            notificationPermission === 'granted' ? 'Notificações ativadas' :
                            notificationPermission === 'denied' ? 'Notificações bloqueadas' :
                            'Ativar notificações de agendamento'
                        }
                    >
                        {notificationPermission === 'granted' ? (
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" /></svg>
                        ) : (
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" clipRule="evenodd" /></svg>
                        )}
                    </button>
                     <button
                        onClick={() => setIsScheduledModalOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-gray-700/80 hover:bg-gray-600 text-white text-sm font-semibold rounded-full shadow-lg transition-all hover:scale-105 active:scale-95"
                        title="Ver denúncias agendadas"
                    >
                        <span>🕒</span>
                        <span className="hidden sm:inline">Agendadas</span>
                    </button>
                     <button
                        onClick={() => setIsSentComplaintsModalOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-gray-700/80 hover:bg-gray-600 text-white text-sm font-semibold rounded-full shadow-lg transition-all hover:scale-105 active:scale-95"
                        title="Ver denúncias enviadas"
                    >
                        <span>📋</span>
                        <span className="hidden sm:inline">Enviadas</span>
                    </button>
                    <button
                        onClick={() => setIsComplaintModalOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-red-600/90 hover:bg-red-500 text-white text-sm font-bold rounded-full shadow-lg shadow-red-900/20 transition-all hover:scale-105 active:scale-95"
                        title="Abrir formulário para registrar uma nova denúncia"
                    >
                        <span>🚨</span>
                        <span className="hidden sm:inline">Nova Denúncia</span>
                    </button>
                     <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 px-4 py-2 bg-gray-700/80 hover:bg-gray-600 text-white text-sm font-semibold rounded-full shadow-lg transition-all hover:scale-105 active:scale-95"
                        title="Sair da conta"
                    >
                        <span>🚪</span>
                        <span className="hidden sm:inline">Sair</span>
                    </button>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-grow px-4 sm:px-8 py-8 max-w-5xl mx-auto w-full">
                {isUnlocked ? (
                     <>
                        {/* Tool Selector */}
                        <div className="flex justify-center mb-8">
                            <div className="flex flex-col sm:flex-row bg-gray-900 p-1.5 rounded-full border border-gray-800">
                                <button
                                    onClick={() => setActiveTool('edit')}
                                    className={`px-6 py-2 text-sm font-bold rounded-full transition-all ${
                                        activeTool === 'edit' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'
                                    }`}
                                >
                                    ✏️ Editar Imagem
                                </button>
                                <button
                                    onClick={() => setActiveTool('generate')}
                                    className={`px-6 py-2 text-sm font-bold rounded-full transition-all ${
                                        activeTool === 'generate' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'
                                    }`}
                                >
                                    🎨 Gerar Imagem
                                </button>
                            </div>
                        </div>
                    
                        {activeTool === 'edit' && (
                            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8 items-start animate-fade-in">
                                {/* Left Column: Controls & Original */}
                                <div className="lg:col-span-2 space-y-8">
                                    {/* Upload Section */}
                                    <div className={`
                                        border-2 border-dashed rounded-2xl transition-all text-center relative overflow-hidden
                                        ${!originalImage ? 'p-6 border-gray-600 hover:border-indigo-500 bg-gray-900/50 cursor-pointer' : 'border-indigo-500/50 bg-gray-900'}
                                    `}>
                                        {!originalImage ? (
                                            <label className="flex flex-col items-center justify-center h-48 cursor-pointer" title="Clique para selecionar uma imagem do seu dispositivo">
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                </svg>
                                                <span className="text-gray-300 font-medium">Clique para enviar uma foto</span>
                                                <span className="text-gray-500 text-sm mt-2">JPG, PNG, WebP suportados</span>
                                                <input
                                                    ref={fileInputRef}
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={handleFileChange}
                                                    className="hidden"
                                                />
                                            </label>
                                        ) : (
                                            <div className="relative group w-full h-64 sm:h-80 bg-black/40 flex items-center justify-center p-2">
                                                <img 
                                                    src={originalImage.src} 
                                                    alt="Miniatura original" 
                                                    className="max-w-full max-h-full object-contain rounded-lg shadow-sm"
                                                />
                                                <button
                                                    onClick={handleReset}
                                                    disabled={!!genState.loadingStep}
                                                    className="absolute top-3 right-3 z-20 bg-gray-900/80 hover:bg-red-600 text-white p-1.5 rounded-full backdrop-blur-sm transition-all opacity-0 group-hover:opacity-100 shadow-lg border border-white/10 disabled:opacity-50 disabled:cursor-not-allowed"
                                                    title="Remover imagem"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                                    </svg>
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Time Selection - Only visible if image is uploaded */}
                                    {originalImage && (
                                        <div className="space-y-6">
                                            <div>
                                                <h3 className="text-lg font-semibold text-gray-200 flex items-center gap-2 mb-4">
                                                    Selecione o Horário
                                                </h3>
                                                <TimeSelector
                                                    selectedTime={selectedTime}
                                                    onSelectTime={setSelectedTime}
                                                    disabled={!!genState.loadingStep}
                                                />

                                                {/* Custom Time Input */}
                                                {selectedTime === TimeOfDay.CUSTOM && (
                                                    <div className="animate-fade-in mt-3">
                                                        <label htmlFor="custom-time" className="block text-sm font-medium text-gray-400 mb-1">
                                                            Descreva o horário e atmosfera desejados
                                                        </label>
                                                        <input
                                                            id="custom-time"
                                                            type="text"
                                                            value={customTimePrompt}
                                                            onChange={(e) => setCustomTimePrompt(e.target.value)}
                                                            placeholder="ex: 23:45 noite chuvosa, ou 'Amanhecer com neblina'..."
                                                            className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-white placeholder-gray-600"
                                                            disabled={!!genState.loadingStep}
                                                            autoFocus
                                                            title="Descreva a condição de iluminação que você deseja na imagem"
                                                        />
                                                    </div>
                                                )}
                                            </div>

                                            {/* Quality Selection */}
                                            <div>
                                                <h3 className="text-sm font-medium text-gray-400 mb-2">
                                                    Qualidade de Saída
                                                </h3>
                                                <div className="flex bg-gray-900 p-1 rounded-lg border border-gray-800">
                                                    {(Object.keys(OutputQuality) as Array<keyof typeof OutputQuality>).map((key) => {
                                                        const q = OutputQuality[key];
                                                        const tooltips = {
                                                            [OutputQuality.LOW]: "Geração mais rápida, ideal para rascunhos e pré-visualizações.",
                                                            [OutputQuality.MEDIUM]: "Equilíbrio ideal entre velocidade e qualidade de detalhes.",
                                                            [OutputQuality.HIGH]: "Geração mais lenta com máxima atenção aos detalhes e realismo."
                                                        };
                                                        return (
                                                            <button
                                                                key={q}
                                                                onClick={() => setQuality(q)}
                                                                disabled={!!genState.loadingStep}
                                                                title={tooltips[q]}
                                                                className={`flex-1 py-2 text-sm font-medium rounded-md transition-all
                                                                    ${quality === q 
                                                                        ? 'bg-gray-700 text-white shadow-sm' 
                                                                        : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/50'
                                                                    }
                                                                    ${!!genState.loadingStep ? 'opacity-50 cursor-not-allowed' : ''}
                                                                `}
                                                            >
                                                                {q}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>

                                            {/* Text Overrides Section */}
                                            <div className="pt-2">
                                                <button 
                                                    onClick={() => setShowTextOverrides(!showTextOverrides)}
                                                    className="flex items-center gap-2 text-sm font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
                                                    title="Clique para exibir ou ocultar os campos de edição de texto"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 transition-transform ${showTextOverrides ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor">
                                                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                                                    </svg>
                                                    Editar Data/Hora na Imagem
                                                </button>
                                                
                                                {showTextOverrides && (
                                                    <div className="grid grid-cols-2 gap-3 mt-3 animate-fade-in p-3 bg-gray-900/50 rounded-xl border border-gray-800">
                                                        <div>
                                                            <label className="block text-xs text-gray-500 mb-1">🕒 Novo Horário</label>
                                                            <input
                                                                type="text"
                                                                value={overrideTime}
                                                                onChange={(e) => setOverrideTime(e.target.value)}
                                                                placeholder="Ex: 19:30"
                                                                className="w-full px-3 py-2 bg-gray-950 border border-gray-700 rounded-lg text-sm focus:ring-1 focus:ring-indigo-500 outline-none placeholder-gray-700"
                                                                disabled={!!genState.loadingStep}
                                                                title="Insira a nova hora no formato HH:MM"
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs text-gray-500 mb-1">📅 Nova Data</label>
                                                            <input
                                                                type="text"
                                                                value={overrideDate}
                                                                onChange={(e) => setOverrideDate(e.target.value)}
                                                                placeholder="Ex: 25/12/2025"
                                                                className="w-full px-3 py-2 bg-gray-950 border border-gray-700 rounded-lg text-sm focus:ring-1 focus:ring-indigo-500 outline-none placeholder-gray-700"
                                                                disabled={!!genState.loadingStep}
                                                                title="Insira a nova data no formato DD/MM/AAAA"
                                                            />
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Transform Action */}
                                            <button
                                                onClick={handleTransform}
                                                disabled={!selectedTime || !!genState.loadingStep || (selectedTime === TimeOfDay.CUSTOM && !customTimePrompt.trim())}
                                                title={!selectedTime ? "Selecione um horário para habilitar" : "Aplicar a transformação na imagem com as configurações atuais"}
                                                className={`
                                                    w-full py-4 px-6 rounded-xl font-bold text-lg flex items-center justify-center gap-3 transition-all
                                                    ${(!selectedTime || !!genState.loadingStep || (selectedTime === TimeOfDay.CUSTOM && !customTimePrompt.trim()))
                                                        ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                                                        : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-900/30'
                                                    }
                                                `}
                                            >
                                                {!!genState.loadingStep ? (
                                                    <>
                                                        <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                        </svg>
                                                        {getLoadingMessage()}
                                                    </>
                                                ) : (
                                                    <>
                                                        <span>Transformar Imagem</span>
                                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 1.414L10.586 9H7a1 1 0 100 2h3.586l-1.293 1.293a1 1 0 101.414 1.414l3-3a1 1 0 000-1.414z" clipRule="evenodd" />
                                                        </svg>
                                                    </>
                                                )}
                                            </button>
                                            {genState.error && (
                                                <div className="p-3 bg-red-900/30 border border-red-800 text-red-200 rounded-lg text-sm animate-fade-in">
                                                    {genState.error}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Right Column: Result Display */}
                                <div className="lg:col-span-3 min-h-[500px] bg-gray-900/50 rounded-3xl border border-gray-800 flex flex-col p-6 relative overflow-hidden">
                                    {!originalImage ? (
                                        <div className="flex-grow flex flex-col items-center justify-center text-center text-gray-500 space-y-4">
                                            <div className="inline-block p-6 bg-gray-900 rounded-full mb-4">
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                                </svg>
                                            </div>
                                            <p className="text-xl font-medium">Sua imagem transformada aparecerá aqui</p>
                                            <p className="text-sm max-w-md mx-auto">Envie uma imagem e selecione um horário do dia para ver a mágica acontecer.</p>
                                        </div>
                                    ) : !!genState.loadingStep ? (
                                        <div className="flex-grow flex flex-col items-center justify-center w-full h-full relative">
                                            <div className="relative w-full h-full flex items-center justify-center overflow-hidden rounded-xl">
                                                 <img 
                                                    src={originalImage.src} 
                                                    alt="Processando..." 
                                                    className="absolute inset-0 w-full h-full object-contain opacity-30 blur-md grayscale animate-pulse"
                                                />
                                                <div className="relative z-10 flex flex-col items-center justify-center p-8 bg-black/40 backdrop-blur-sm rounded-2xl border border-white/10">
                                                    <div className="animate-spin mb-4">
                                                        <svg className="h-10 w-10 text-indigo-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                        </svg>
                                                    </div>
                                                    <span className="text-xl font-bold text-white tracking-widest">{genState.loadingStep === 'optimizing' ? 'OTIMIZANDO' : 'GERANDO...'}</span>
                                                    <span className="text-indigo-300 text-sm mt-2">{genState.loadingStep === 'optimizing' ? 'Preparando sua imagem...' : 'Reiluminando sua cena'}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ) : genState.resultImage ? (
                                        <div className="w-full h-full flex flex-col animate-fade-in">
                                            <div className="flex justify-between items-center mb-4 flex-shrink-0">
                                                <h3 className="text-xl font-semibold text-white flex items-center gap-2 truncate mr-4">
                                                    <span className="text-2xl">✨</span> 
                                                    <span className="truncate">
                                                        Transformação: {selectedTime === TimeOfDay.CUSTOM ? customTimePrompt : selectedTime}
                                                    </span>
                                                </h3>
                                                <a
                                                    href={genState.resultImage}
                                                    download={downloadFilename}
                                                    className="flex-shrink-0 flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium transition-colors text-white shadow-lg shadow-indigo-900/20"
                                                    title="Baixar a imagem transformada em alta resolução"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                                        <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                                                    </svg>
                                                    Baixar HD
                                                </a>
                                            </div>
                                            <ZoomableImage
                                                src={genState.resultImage}
                                                compareSrc={originalImage.src}
                                                alt="Resultado Transformado"
                                                className="flex-grow w-full bg-black/30 rounded-xl shadow-2xl border border-white/5"
                                            />
                                        </div>
                                    ) : (
                                         <div className="flex-grow flex flex-col items-center justify-center text-center text-gray-400 space-y-4 opacity-60">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            <p>Selecione um horário e clique em Transformar</p>
                                        </div>
                                    )}
                                </div>

                            </div>
                        )}
                        {activeTool === 'generate' && (
                            <ImageGenerator />
                        )}
                    </>
                ) : (
                    <WelcomePanel onNewComplaintClick={() => setIsComplaintModalOpen(true)} />
                )}
               
            </main>

            {/* Modals */}
            <ComplaintModal 
                isOpen={isComplaintModalOpen} 
                onClose={() => setIsComplaintModalOpen(false)} 
                onComplaintSubmit={handleComplaintSubmit}
                onComplaintSchedule={handleComplaintSchedule}
            />
            <SentComplaintsModal 
                isOpen={isSentComplaintsModalOpen} 
                onClose={() => setIsSentComplaintsModalOpen(false)}
                complaints={sentComplaints}
            />
            <ScheduledComplaintsModal
                isOpen={isScheduledModalOpen}
                onClose={() => setIsScheduledModalOpen(false)}
                complaints={scheduledComplaints}
                onCancelSchedule={handleCancelSchedule}
            />
            <PasswordModal
                isOpen={isPasswordModalOpen}
                onClose={() => setIsPasswordModalOpen(false)}
                onSuccess={handleUnlockSuccess}
            />
        </div>
    );
};

export default App;