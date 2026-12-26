// Relógio controlado dos testes: desloca o `Date` do processo, para o resultado não depender da hora
// em que a suíte roda. Só os testes carregam este arquivo (no próprio processo, no processo principal
// com `electron -r` e na janela pelo DevTools); o aplicativo não tem gancho nenhum.
function deslocarRelogio(desvio) {
  const Real = (globalThis.DataReal ??= globalThis.Date)
  globalThis.Date = class extends Real {
    constructor(...a) {
      super(...(a.length ? a : [Real.now() + desvio]))
    }
    static now() {
      return Real.now() + desvio
    }
  }
  return desvio
}

module.exports = deslocarRelogio
if (process.env.SANTUARIO_E2E_DESVIO) deslocarRelogio(Number(process.env.SANTUARIO_E2E_DESVIO))
