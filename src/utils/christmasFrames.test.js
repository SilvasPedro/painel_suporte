import { describe, it, expect } from 'vitest';
import { getFrameShape } from './christmasFrames';

describe('getFrameShape', () => {
    it('reconhece círculos e quadrados arredondados', () => {
        expect(getFrameShape({ width: 40, height: 40, radius: 9999 })).toBe('circle');
        expect(getFrameShape({ width: 96, height: 96, radius: 32 })).toBe('soft');
    });

    it('recusa miniaturas com cantos pequenos, imagens largas e tamanhos extremos', () => {
        expect(getFrameShape({ width: 96, height: 96, radius: 8 })).toBeNull();
        expect(getFrameShape({ width: 200, height: 100, radius: 9999 })).toBeNull();
        expect(getFrameShape({ width: 16, height: 16, radius: 9999 })).toBeNull();
        expect(getFrameShape({ width: 600, height: 600, radius: 9999 })).toBeNull();
    });
});
