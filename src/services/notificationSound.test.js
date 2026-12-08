import { describe, it, expect, vi, beforeEach } from 'vitest';

let christmas = false;
vi.mock('../utils/christmasMode', () => ({ getChristmas: () => christmas }));

const oscillators = [];
class FakeAudioContext {
    constructor() { this.currentTime = 0; this.state = 'running'; this.destination = {}; }
    createOscillator() {
        const o = { type: '', frequency: { setValueAtTime: vi.fn() }, connect: vi.fn(), start: vi.fn(), stop: vi.fn() };
        oscillators.push(o);
        return o;
    }
    createGain() {
        return { gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn() };
    }
}

beforeEach(() => {
    oscillators.length = 0;
    vi.stubGlobal('window', { AudioContext: FakeAudioContext });
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
});

describe('playNotificationChime', () => {
    it('toca o chime padrão fora do Natal (2 notas)', async () => {
        christmas = false;
        const { playNotificationChime } = await import('./notificationSound');
        playNotificationChime('feedback');
        expect(oscillators).toHaveLength(2);
    });

    it('toca o badalo de sino no Natal (2 batidas com parciais)', async () => {
        christmas = true;
        const { playNotificationChime } = await import('./notificationSound');
        playNotificationChime('feedback');
        expect(oscillators).toHaveLength(6);
        expect(oscillators[0].frequency.setValueAtTime.mock.calls[0][0]).toBeCloseTo(987.77, 1);
    });
});
