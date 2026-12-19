// =========================================================
// CALENDÁRIO LITÚRGICO (Rito Romano, adaptado ao Brasil)
// A partir de uma data, diz o dia/tempo litúrgico e a cor.
// A interface mostra essa cor num ponto ao lado do nome do dia.
//
// Cobre tempos, domingos e as solenidades que mudam o repertório.
// Memórias de santos durante a semana não entram.
// =========================================================
(function (global) {
  const DIA = 86400000;
  const utc = (a, m, d) => Date.UTC(a, m - 1, d);
  const diaSemana = (t) => new Date(t).getUTCDay(); // 0 = domingo

  // Algoritmo de Meeus/Butcher
  function pascoa(ano) {
    const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mes = Math.floor((h + l - 7 * m + 114) / 31);
    return utc(ano, mes, ((h + l - 7 * m + 114) % 31) + 1);
  }

  // 1º domingo do Advento: quatro domingos antes do Natal
  function inicioAdvento(ano) {
    const natal = utc(ano, 12, 25);
    return natal - ((diaSemana(natal) || 7) + 21) * DIA;
  }

  // Primeiro domingo em ou depois de uma data
  const domingoApartir = (t) => t + ((7 - diaSemana(t)) % 7) * DIA;

  function solenidadesFixas(ano) {
    const ss = utc(ano, 11, 1);
    // Todos os Santos passa para o domingo seguinte, exceto quando ele seria Finados
    const todosSantos = diaSemana(ss) === 6 ? ss : domingoApartir(ss);
    return [
      [utc(ano, 2, 2), "Apresentação do Senhor", "branco"],
      [utc(ano, 6, 24), "Natividade de São João Batista", "branco"],
      [domingoApartir(utc(ano, 6, 28)), "São Pedro e São Paulo", "vermelho"],
      [utc(ano, 8, 6), "Transfiguração do Senhor", "branco"],
      [domingoApartir(utc(ano, 8, 15)), "Assunção de Nossa Senhora", "branco"],
      [utc(ano, 9, 14), "Exaltação da Santa Cruz", "vermelho"],
      [utc(ano, 10, 12), "Nossa Senhora Aparecida", "branco"],
      [todosSantos, "Todos os Santos", "branco"],
      [utc(ano, 11, 2), "Fiéis Defuntos", "roxo"],
      [utc(ano, 11, 9), "Dedicação da Basílica do Latrão", "branco"],
      [utc(ano, 12, 8), "Imaculada Conceição", "branco"],
    ];
  }

  function semanaOuDomingo(t, n, domingoDe, semanaDe) {
    return diaSemana(t) === 0 ? `${n}º Domingo ${domingoDe}` : `${n}ª semana ${semanaDe}`;
  }

  // Aceita Date ou texto "AAAA-MM-DD..."; devolve { nome, cor } ou null.
  function diaLiturgico(data) {
    let ano, mes, dia;
    if (typeof data === "string") {
      [ano, mes, dia] = data.split("T")[0].split("-").map(Number);
    } else if (data instanceof Date) {
      ano = data.getFullYear(); mes = data.getMonth() + 1; dia = data.getDate();
    }
    if (!ano || !mes || !dia) return null;

    const t = utc(ano, mes, dia);
    const dow = diaSemana(t);
    const P = pascoa(ano);
    const advento = inicioAdvento(ano);
    const dP = Math.round((t - P) / DIA); // dias em relação à Páscoa
    const r = (nome, cor) => ({ nome, cor });

    // --- Natal (o que cai em dezembro) ---
    if (t >= utc(ano, 12, 25)) {
      if (dia === 25) return r("Natal do Senhor", "branco");
      const natalDomingo = diaSemana(utc(ano, 12, 25)) === 0;
      if (natalDomingo ? dia === 30 : dow === 0) return r("Sagrada Família", "branco");
      return r("Oitava do Natal", "branco");
    }

    // --- Natal (o que cai em janeiro) ---
    const epifania = domingoApartir(utc(ano, 1, 2));
    const diaEpifania = new Date(epifania).getUTCDate();
    const batismo = epifania + (diaEpifania >= 7 ? 1 : 7) * DIA;
    if (t <= batismo) {
      if (mes === 1 && dia === 1) return r("Santa Maria, Mãe de Deus", "branco");
      if (t === epifania) return r("Epifania do Senhor", "branco");
      if (t === batismo) return r("Batismo do Senhor", "branco");
      return r("Tempo do Natal", "branco");
    }

    // --- Quaresma, Semana Santa e Páscoa ---
    if (dP >= -46 && dP <= 49) {
      if (dP === -46) return r("Quarta-feira de Cinzas", "roxo");
      if (dP === -7) return r("Domingo de Ramos", "vermelho");
      if (dP === -3) return r("Quinta-feira Santa", "branco");
      if (dP === -2) return r("Sexta-feira da Paixão", "vermelho");
      if (dP === -1) return r("Vigília Pascal", "branco");
      if (dP > -7 && dP < 0) return r("Semana Santa", "roxo");
      if (dP < 0) {
        if (dow !== 0 && mes === 3 && dia === 19) return r("São José", "branco");
        if (dow !== 0 && mes === 3 && dia === 25) return r("Anunciação do Senhor", "branco");
        if (dP < -42) return r("Quaresma", "roxo");
        const n = Math.floor((dP + 42) / 7) + 1;
        return r(semanaOuDomingo(t, n, "da Quaresma", "da Quaresma"), n === 4 && dow === 0 ? "rosa" : "roxo");
      }
      if (dP === 0) return r("Domingo de Páscoa", "branco");
      if (dP < 7) return r("Oitava da Páscoa", "branco");
      if (dP === 42) return r("Ascensão do Senhor", "branco");
      if (dP === 49) return r("Pentecostes", "vermelho");
      return r(semanaOuDomingo(t, Math.floor(dP / 7) + 1, "da Páscoa", "da Páscoa"), "branco");
    }

    // --- Advento ---
    if (t >= advento) {
      if (mes === 12 && dia === 8) return r("Imaculada Conceição", "branco");
      const n = Math.floor((t - advento) / DIA / 7) + 1;
      return r(semanaOuDomingo(t, n, "do Advento", "do Advento"), n === 3 && dow === 0 ? "rosa" : "roxo");
    }

    // --- Tempo Comum, com suas solenidades ---
    if (dP === 56) return r("Santíssima Trindade", "branco");
    if (dP === 60) return r("Corpus Christi", "branco");
    if (dP === 68) return r("Sagrado Coração de Jesus", "branco");
    if (t === advento - 7 * DIA) return r("Cristo Rei do Universo", "branco");
    const fixa = solenidadesFixas(ano).find(([q]) => q === t);
    if (fixa) return r(fixa[1], fixa[2]);

    const domingo = t - dow * DIA;
    const n = dP < 0
      ? Math.round((domingo - (batismo - diaSemana(batismo) * DIA)) / DIA / 7) + 1
      : 34 - Math.round((advento - 7 * DIA - domingo) / DIA / 7);
    return r(semanaOuDomingo(t, n, "do Tempo Comum", "do Tempo Comum"), "verde");
  }

  global.diaLiturgico = diaLiturgico;
})(typeof window !== "undefined" ? window : globalThis);
