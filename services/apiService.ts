import { User, Complaint } from '../types';

// Simulate network latency
const FAKE_DELAY = 500;

const simulateNetwork = <T>(data: T): Promise<T> => {
    return new Promise(resolve => setTimeout(() => resolve(data), FAKE_DELAY));
};

// --- Database Initialization ---
const DB_KEY = 'seda_denuncias_db';

interface Database {
    users: User[];
    complaints: Complaint[];
}

const getDb = (): Database => {
    try {
        const db = localStorage.getItem(DB_KEY);
        return db ? JSON.parse(db) : { users: [], complaints: [] };
    } catch (e) {
        console.error("Failed to parse DB from localStorage", e);
        return { users: [], complaints: [] };
    }
};

const saveDb = (db: Database) => {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
};

// --- API Service ---
export const apiService = {
    // --- User Auth ---
    async register(userData: Omit<User, 'id'>): Promise<User> {
        await simulateNetwork(null);
        const db = getDb();

        const userExists = db.users.some(u => u.identifier === userData.identifier);
        if (userExists) {
            throw new Error('Este Email ou Número de Telefone já está em uso.');
        }

        const newUser: User = {
            ...userData,
            id: new Date().toISOString() + Math.random(),
        };
        db.users.push(newUser);
        saveDb(db);
        return newUser;
    },

    async login(identifier: string, password: string): Promise<User> {
        await simulateNetwork(null);
        const db = getDb();

        const user = db.users.find(u => u.identifier === identifier && u.password === password);
        if (!user) {
            throw new Error('Email/Número ou senha inválidos.');
        }
        return user;
    },
    
    // --- Data Fetching ---
    async getInitialData(userId: string): Promise<{ sent: Complaint[], scheduled: Complaint[] }> {
        await simulateNetwork(null);
        const db = getDb();
        const userComplaints = db.complaints.filter(c => c.userId === userId);

        const sent = userComplaints.filter(c => !c.scheduledFor);
        const scheduled = userComplaints.filter(c => !!c.scheduledFor);
        
        return { sent, scheduled };
    },
    
    // --- Complaint Actions ---
    async submitComplaint(complaintData: Omit<Complaint, 'id' | 'userId' | 'scheduledFor'>, userId: string): Promise<Complaint> {
        await simulateNetwork(null);
        const db = getDb();
        const newComplaint: Complaint = {
            ...complaintData,
            id: new Date().toISOString() + Math.random(),
            userId: userId,
        };
        db.complaints.push(newComplaint);
        saveDb(db);
        return newComplaint;
    },

    async scheduleComplaint(complaintData: Omit<Complaint, 'id' | 'userId'>, userId: string): Promise<Complaint> {
        await simulateNetwork(null);
        const db = getDb();
        const newScheduledComplaint: Complaint = {
            ...complaintData,
            id: new Date().toISOString() + Math.random(),
            userId: userId,
        };
        db.complaints.push(newScheduledComplaint);
        saveDb(db);
        return newScheduledComplaint;
    },
    
    async cancelScheduledComplaint(complaintId: string, userId: string): Promise<void> {
        await simulateNetwork(null);
        let db = getDb();
        db.complaints = db.complaints.filter(c => !(c.id === complaintId && c.userId === userId));
        saveDb(db);
    },

    async processScheduledComplaint(complaint: Complaint): Promise<Complaint> {
        await simulateNetwork(null);
        let db = getDb();
        
        const complaintIndex = db.complaints.findIndex(c => c.id === complaint.id);
        
        if (complaintIndex > -1) {
            const { scheduledFor, notificationSent, ...sentComplaint } = db.complaints[complaintIndex];
            db.complaints[complaintIndex] = sentComplaint as Complaint;
            saveDb(db);
            return sentComplaint as Complaint;
        }
        
        throw new Error("Complaint to process not found in DB.");
    },

    async markNotificationAsSent(complaintId: string, userId: string): Promise<Complaint> {
        await simulateNetwork(null);
        let db = getDb();
        const complaintIndex = db.complaints.findIndex(c => c.id === complaintId && c.userId === userId);

        if (complaintIndex > -1) {
            db.complaints[complaintIndex].notificationSent = true;
            saveDb(db);
            return db.complaints[complaintIndex];
        }

        throw new Error("Complaint to mark notification not found in DB.");
    }
};