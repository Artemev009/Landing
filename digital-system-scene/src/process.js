const DEMOS = {
  stream: {
    stages: [['Цепочка действий',2.2],['Вычислительный модуль',2.3],['Передача в ядро',1.45],['Обновление аналитики',1.5]],
    values: [.24,.38,.43,.56,.62,.74,.85], score: 96, label: '96% · поток обработан',
  },
  anomaly: {
    stages: [['Цепочка действий',1.65],['Проверка ответвления',1.55],['Вычислительный модуль',2.3],
      ['Чтение памяти и передача в ядро',2.05],['Обновление аналитики',1.5]],
    values: [.26,.4,.32,.88,.36,.78,.32], score: 29, label: '2 аномалии обнаружены',
  },
};

export function createProcess() {
  let phase = 0, time = 0;
  let scenario = 'stream', status = 'ready', result = null;
  let rate = 1;

  function reset() {
    phase = time = 0;
    status = 'ready';
    result = null;
  }

  return {
    select(value) {
      if (value === scenario || !Object.hasOwn(DEMOS,value)) return;
      scenario = value;
      reset();
    },
    setRate(value) { if (Number.isFinite(value)) rate = Math.max(.5,Math.min(2,value)); },
    run() {
      if (status === 'running') return;
      if (status !== 'paused') reset();
      status = 'running';
    },
    stop() { if (status === 'running') status = 'paused'; },
    reset,
    update(seconds) {
      if (status !== 'running' || !Number.isFinite(seconds) || seconds <= 0) return;
      const {stages,values,score,label} = DEMOS[scenario];
      time += seconds * rate;
      while (time >= stages[phase][1]) {
        time -= stages[phase][1];
        if (phase === stages.length-1) {
          status = 'done';
          result = {scenario,values,score,label};
          time = stages[phase][1];
          return;
        }
        phase++;
      }
    },
    snapshot() {
      const [stage,duration] = DEMOS[scenario].stages[phase];
      return { status, scenario, result, phase, fraction: time/duration, stage };
    },
  };
}
