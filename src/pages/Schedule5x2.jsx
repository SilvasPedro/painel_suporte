import React from 'react';
import Schedule5x2Cycle from './Schedule5x2Cycle';

/**
 * Escala 5x2: a partir de 16/12/2026 (até 28/02/2027), em rodízio de 3 semanas ou por data, importado de CSV e gravado em
 * `schedule_5x2/cycle`. As folgas semanais fixas por dia da semana foram retiradas da tela.
 */
export default function Schedule5x2({ readOnly = false }) {
    return (
        <div className="flex-1 flex flex-col overflow-hidden">
            <Schedule5x2Cycle readOnly={readOnly} />
        </div>
    );
}
