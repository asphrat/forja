import { describe, expect, it } from 'vitest';
import {
  boredomError,
  boredomFeedback,
  boredomHistory,
  completionRate,
  correctedMinutes,
  correctionFactor,
  correctionFactorFromRatios,
  dayFit,
  isProof,
  meanBoredomError,
  proofCount,
  shouldSplit,
  timeRatios,
} from '../prediction';
import type { TaskStats } from '../types';

let seq = 0;
const task = (o: Partial<TaskStats> = {}): TaskStats => ({
  id: `t${++seq}`,
  category: 'Estudo',
  predictionSkipped: false,
  completed: true,
  completedAt: seq,
  minimalDone: false,
  postpones: 0,
  actualMin: 30,
  predictedMin: 30,
  predictedBoredom: 7,
  actualBoredom: 5,
  ...o,
});
const many = (n: number, o: Partial<TaskStats>) => Array.from({ length: n }, () => task(o));

describe('fator de correção de tempo', () => {
  it('vale exatamente 1 com 0 tarefas', () => {
    expect(correctionFactorFromRatios([])).toBe(1);
    expect(correctionFactor([]).value).toBe(1);
  });
  it('com 1 tarefa fica perto de 1 (crença inicial pesa 5)', () => {
    // razão 2 → exp(ln2 / 6)
    expect(correctionFactorFromRatios([2])).toBeCloseTo(Math.exp(Math.log(2) / 6), 12);
    expect(correctionFactorFromRatios([2])).toBeCloseTo(1.1225, 3);
  });
  it('com 5 tarefas, metade do caminho em escala log', () => {
    expect(correctionFactorFromRatios(Array(5).fill(2))).toBeCloseTo(Math.sqrt(2), 12);
  });
  it('com 50 tarefas segue o histórico', () => {
    const f = correctionFactorFromRatios(Array(50).fill(1.6));
    expect(f).toBeCloseTo(Math.exp((50 * Math.log(1.6)) / 55), 12);
    expect(f).toBeGreaterThan(1.5);
  });
  it('razões que se compensam dão 1', () => {
    expect(correctionFactorFromRatios([2, 0.5])).toBeCloseTo(1, 12);
  });
  it('valores extremos continuam finitos e positivos', () => {
    const big = correctionFactorFromRatios([1e6]);
    const small = correctionFactorFromRatios([1e-6]);
    expect(Number.isFinite(big) && big > 1).toBe(true);
    expect(small > 0 && small < 1).toBe(true);
    expect(big * small).toBeCloseTo(1, 9);
  });
  it('ignora tarefas sem previsão, puladas, abertas ou com tempo zero', () => {
    const tasks = [
      task({ predictedMin: undefined }),
      task({ predictionSkipped: true }),
      task({ completed: false }),
      task({ actualMin: 0 }),
      task({ predictedMin: 0 }),
      task({ predictedMin: 10, actualMin: 20 }),
    ];
    expect(timeRatios(tasks)).toEqual([2]);
  });
  it('usa o fator da categoria só com 8 ou mais tarefas', () => {
    const estudo7 = many(7, { category: 'Estudo', predictedMin: 10, actualMin: 30 });
    const trabalho = many(10, { category: 'Trabalho', predictedMin: 10, actualMin: 10 });
    const f7 = correctionFactor([...estudo7, ...trabalho], 'Estudo');
    expect(f7.scope).toBe('global');
    expect(f7.basedOn).toBe(17);

    const estudo8 = [...estudo7, task({ category: 'Estudo', predictedMin: 10, actualMin: 30 })];
    const f8 = correctionFactor([...estudo8, ...trabalho], 'Estudo');
    expect(f8.scope).toBe('categoria');
    expect(f8.basedOn).toBe(8);
    expect(f8.value).toBeCloseTo(Math.exp((8 * Math.log(3)) / 13), 12);
  });
  it('tempo corrigido e sugestão de dividir acima de 90 min', () => {
    expect(correctedMinutes(40, 1.6)).toBe(64);
    expect(shouldSplit(90)).toBe(false);
    expect(shouldSplit(91)).toBe(true);
  });
  it('check-in da manhã avisa quando as prioridades não cabem', () => {
    const history = many(8, { category: 'Estudo', predictedMin: 10, actualMin: 20 });
    const fit = dayFit([{ category: 'Estudo', predictedMin: 100 }, { category: 'X' }], history, 150);
    expect(fit.totalMin).toBe(Math.round(100 * Math.exp((8 * Math.log(2)) / 13)));
    expect(fit.fits).toBe(false);
    expect(dayFit([{ category: 'Estudo', predictedMin: 30 }], [], 150)).toEqual({ totalMin: 30, capacityMin: 150, fits: true });
  });
});

describe('previsão vs. realidade (chatice)', () => {
  it('erro = prevista − real', () => {
    expect(boredomError({ predictedBoredom: 8, actualBoredom: 5 })).toBe(3);
    expect(boredomError({ predictedBoredom: 3, actualBoredom: 5 })).toBe(-2);
    expect(boredomError({ predictedBoredom: undefined, actualBoredom: 5 })).toBeNull();
  });
  it('erro médio ignora previsões puladas e tarefas abertas', () => {
    const tasks = [
      task({ predictedBoredom: 8, actualBoredom: 5 }),
      task({ predictedBoredom: 6, actualBoredom: 5 }),
      task({ predictionSkipped: true, predictedBoredom: 10, actualBoredom: 1 }),
      task({ completed: false, predictedBoredom: 10, actualBoredom: 1 }),
    ];
    expect(meanBoredomError(tasks)).toBe(2);
    expect(meanBoredomError([])).toBeNull();
  });
  it('feedback na hora de prever só com 3+ tarefas da categoria', () => {
    const two = many(2, { predictedBoredom: 8, actualBoredom: 5 });
    expect(boredomFeedback(two, 'Estudo', 8)).toBeNull();
    const three = [...two, task({ predictedBoredom: 8, actualBoredom: 5 })];
    expect(boredomFeedback(three, 'Estudo', 8)).toEqual({ expected: 5, basedOn: 3 });
    expect(boredomFeedback(three, 'Trabalho', 8)).toBeNull();
  });
  it('feedback fica entre 1 e 10', () => {
    const t = many(3, { predictedBoredom: 10, actualBoredom: 1 });
    expect(boredomFeedback(t, 'Estudo', 2)?.expected).toBe(1);
  });
  it('histórico traz só as últimas 30', () => {
    const t = many(40, {});
    const h = boredomHistory(t);
    expect(h).toHaveLength(30);
    expect(h[29].id).toBe(t[39].id);
  });
});

describe('provas de identidade', () => {
  it('tarefa sem sessão e sem versão mínima não conta como prova', () => {
    expect(isProof(task({ actualMin: 0, minimalDone: false }))).toBe(false);
    expect(isProof(task({ actualMin: 1.9 }))).toBe(false);
  });
  it('conta com 2+ min de sessão ou versão mínima feita', () => {
    expect(isProof(task({ actualMin: 2 }))).toBe(true);
    expect(isProof(task({ actualMin: 0, minimalDone: true }))).toBe(true);
  });
  it('tarefa aberta não é prova', () => {
    expect(isProof(task({ completed: false }))).toBe(false);
  });
  it('contador soma as provas', () => {
    expect(proofCount([task(), task({ actualMin: 0 }), task({ minimalDone: true, actualMin: 0 })])).toBe(2);
  });
  it('taxa de conclusão = concluídas ÷ iniciadas nos últimos 30 dias', () => {
    const now = 100 * 86_400_000;
    const day = (d: number) => now - d * 86_400_000;
    const tasks = [
      task({ startedAt: day(1) }),
      task({ startedAt: day(2), completed: false }),
      task({ startedAt: day(3), completed: false }),
      task({ startedAt: day(40) }), // fora da janela
      task({ startedAt: undefined, completed: false }), // nunca iniciada
      task({ startedAt: undefined, minimalDone: true, completedAt: day(5) }),
    ];
    expect(completionRate(tasks, now)).toBe(2 / 4);
    expect(completionRate([], now)).toBeNull();
  });
});
