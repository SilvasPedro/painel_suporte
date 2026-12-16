import { describe, it, expect } from 'vitest';
import { SHIFTS, OPERATIONAL_SHIFT_IDS, normalizeShift, shiftOf, isShift, shiftFromHours, shiftConfig } from './shifts';

describe('turnos oficiais', () => {
    it('tem os três turnos da operação e a Gestão com os horários da planilha', () => {
        expect(SHIFTS.map((s) => `${s.id} ${s.start}-${s.end}`)).toEqual([
            'Abertura 08:00-16:12', 'Intermediário 09:00-17:12', 'Encerramento 11:48-20:00', 'Gestão 09:00-18:24'
        ]);
        expect(OPERATIONAL_SHIFT_IDS).toEqual(['Abertura', 'Intermediário', 'Encerramento']);
        expect(normalizeShift('Gestão')).toBe('Gestão');
        expect(normalizeShift('gestao')).toBe('Gestão');
        expect(shiftFromHours('09:00–18:24')).toBe('Gestão');
    });

    it('traduz os turnos antigos', () => {
        expect(normalizeShift('Manhã I')).toBe('Abertura');
        expect(normalizeShift('Manhã')).toBe('Abertura');
        expect(normalizeShift('Manha 1')).toBe('Abertura');
        expect(normalizeShift('Manhã II')).toBe('Intermediário');
        expect(normalizeShift('manhã 2')).toBe('Intermediário');
        expect(normalizeShift('Tarde')).toBe('Intermediário');
        expect(normalizeShift('Tarde II')).toBe('Intermediário');
        expect(normalizeShift('Noturno')).toBe('Encerramento');
        expect(normalizeShift('Noite')).toBe('Encerramento');
    });

    it('mantém os novos e aceita variações', () => {
        expect(normalizeShift('Abertura')).toBe('Abertura');
        expect(normalizeShift('intermediario')).toBe('Intermediário');
        expect(normalizeShift('INTERMEDIÁRIO')).toBe('Intermediário');
        expect(normalizeShift(' Encerramento ')).toBe('Encerramento');
    });

    it('vazio usa o padrão e desconhecido volta como está', () => {
        expect(normalizeShift('')).toBe('Abertura');
        expect(normalizeShift(null)).toBe('Abertura');
        expect(normalizeShift(undefined, '')).toBe('');
        expect(normalizeShift('Madrugada')).toBe('Madrugada');
    });

    it('lê o turno do colaborador e compara', () => {
        expect(shiftOf({ shift: 'Noturno' })).toBe('Encerramento');
        expect(shiftOf({ turno: 'Manhã II' })).toBe('Intermediário');
        expect(shiftOf({})).toBe('Abertura');
        expect(isShift('Noite', 'Encerramento')).toBe(true);
        expect(isShift('', 'Abertura')).toBe(false);
        expect(shiftConfig('Manhã I').hours).toBe('08:00 às 16:12');
        expect(shiftConfig('Madrugada')).toBeUndefined();
    });

    it('descobre o turno pelo horário da planilha', () => {
        expect(shiftFromHours('08:00–16:12')).toBe('Abertura');
        expect(shiftFromHours('09:00–17:12')).toBe('Intermediário');
        expect(shiftFromHours('11:48–20:00')).toBe('Encerramento');
        expect(shiftFromHours('09:00–18:24')).toBe('Gestão');
        expect(shiftFromHours('')).toBeNull();
    });
});
