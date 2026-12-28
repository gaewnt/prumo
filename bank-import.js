(function (global) {
  'use strict';

  function normalizeText(str) {
    if (!str) return '';
    return String(str)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function decodeFileBuffer(buffer) {
    var bytes = new Uint8Array(buffer);
    if (bytes.length >= 3 && bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF) {
      return new TextDecoder('utf-8').decode(bytes.subarray(3));
    }
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch (e) {
      return new TextDecoder('windows-1252').decode(bytes);
    }
  }

  function parseNumber(raw) {
    if (raw === null || raw === undefined) return NaN;
    var s = String(raw).trim();
    if (!s) return NaN;

    var isNegative = false;
    if (/^\(.*\)$/.test(s)) {
      isNegative = true;
      s = s.slice(1, -1);
    }
    if (/[dD]$/.test(s) && !/[a-zA-Z]{2}$/.test(s)) {
      isNegative = true;
      s = s.slice(0, -1);
    }
    s = s.replace(/R\$/gi, '').replace(/\s+/g, '');
    if (s.indexOf('-') !== -1) {
      isNegative = true;
      s = s.replace(/-/g, '');
    }
    s = s.replace(/\+/g, '');

    // Brazilian format: 1.234,56 or 123,45
    if (/,/.test(s) && /\./.test(s)) {
      if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
        s = s.replace(/\./g, '').replace(',', '.');
      } else {
        s = s.replace(/,/g, '');
      }
    } else if (/,/.test(s)) {
      s = s.replace(',', '.');
    }

    var n = parseFloat(s);
    if (isNaN(n)) return NaN;
    return isNegative ? -Math.abs(n) : n;
  }

  function parseDateISO(raw, defaultYear) {
    if (!raw) return '';
    var s = String(raw).trim();

    // YYYY-MM-DD or YYYY/MM/DD
    var mIso = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (mIso) {
      return mIso[1] + '-' + mIso[2].padStart(2, '0') + '-' + mIso[3].padStart(2, '0');
    }

    // OFX YYYYMMDD...
    var mOfx = s.match(/^(\d{4})(\d{2})(\d{2})/);
    if (mOfx) {
      return mOfx[1] + '-' + mOfx[2] + '-' + mOfx[3];
    }

    // DD/MM/YYYY or DD-MM-YYYY
    var mBr = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/);
    if (mBr) {
      var year = mBr[3].length === 2 ? '20' + mBr[3] : mBr[3];
      return year + '-' + mBr[2].padStart(2, '0') + '-' + mBr[1].padStart(2, '0');
    }

    // DD/MM without year
    var mShort = s.match(/^(\d{1,2})[-/](\d{1,2})$/);
    if (mShort) {
      var yr = defaultYear || String(new Date().getFullYear());
      return yr + '-' + mShort[2].padStart(2, '0') + '-' + mShort[1].padStart(2, '0');
    }

    return '';
  }

  function splitCSVLine(line, delimiter) {
    var result = [];
    var cur = '';
    var inQuotes = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        result.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    result.push(cur.trim());
    return result;
  }

  function detectDelimiter(lines) {
    var sample = lines.slice(0, 15).join('\n');
    var semis = (sample.match(/;/g) || []).length;
    var commas = (sample.match(/,/g) || []).length;
    var tabs = (sample.match(/\t/g) || []).length;
    if (tabs > semis && tabs > commas) return '\t';
    return semis >= commas ? ';' : ',';
  }

  function extractOfxTag(block, tag) {
    var reXml = new RegExp('<' + tag + '>([^<\\r\\n]*)', 'i');
    var m = block.match(reXml);
    return m ? m[1].trim() : '';
  }

  function parseOFX(text) {
    var isCreditCard = /<CCACCTFROM>|<CREDITCARDMSGSRSV1>/i.test(text);
    var blocks = text.match(/<STMTTRN>[\s\S]*?(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>)/gi) || [];
    var items = [];

    blocks.forEach(function (blk) {
      var dt = parseDateISO(extractOfxTag(blk, 'DTPOSTED'));
      var amt = parseNumber(extractOfxTag(blk, 'TRNAMT'));
      var trnType = (extractOfxTag(blk, 'TRNTYPE') || '').toUpperCase();
      var fitid = extractOfxTag(blk, 'FITID');
      var name = extractOfxTag(blk, 'NAME');
      var memo = extractOfxTag(blk, 'MEMO');
      var desc = memo && name && normalizeText(memo) !== normalizeText(name)
        ? name + ' — ' + memo
        : (memo || name || 'Movimentação OFX');

      if (!dt || isNaN(amt) || amt === 0) return;

      var type = amt < 0 || trnType === 'DEBIT' || trnType === 'POS' || trnType === 'ATM'
        ? 'expense'
        : 'income';
      if (amt > 0 && trnType === 'CREDIT') type = 'income';

      items.push({
        date: dt,
        description: desc.replace(/\s+/g, ' ').trim(),
        amount: Math.abs(amt),
        type: type,
        externalId: fitid || '',
        rawCategory: '',
        sourceIsCard: isCreditCard
      });
    });

    return {
      format: 'OFX',
      bankLabel: isCreditCard ? 'OFX (Cartão de Crédito)' : 'OFX Universal (Conta)',
      items: items
    };
  }

  function findHeaderRowIndex(lines, delimiter) {
    var dateTokens = ['data', 'date', 'dt', 'lancamento'];
    var descTokens = ['descricao', 'historico', 'title', 'titulo', 'estabelecimento', 'lancamento', 'memo', 'detalhe', 'movimento'];
    var amtTokens = ['valor', 'amount', 'credito', 'debito', 'entrada', 'saida'];

    for (var i = 0; i < Math.min(lines.length, 30); i++) {
      var cols = splitCSVLine(lines[i], delimiter).map(normalizeText);
      if (cols.length < 2) continue;
      var hasDate = cols.some(function (c) {
        return dateTokens.some(function (tk) { return c === tk || c.indexOf(tk) !== -1; });
      });
      var hasDescOrAmt = cols.some(function (c) {
        return descTokens.concat(amtTokens).some(function (tk) { return c === tk || c.indexOf(tk) !== -1; });
      });
      if (hasDate && hasDescOrAmt) return i;
    }
    return 0;
  }

  function detectBankPreset(headersNorm) {
    var joined = headersNorm.join('|');
    if (headersNorm.indexOf('date') !== -1 && headersNorm.indexOf('title') !== -1 && headersNorm.indexOf('amount') !== -1) {
      return { id: 'nubank_card', label: 'Nubank (Fatura Cartão CSV)', isCard: true };
    }
    if (headersNorm.indexOf('data') !== -1 && headersNorm.indexOf('identificador') !== -1 && headersNorm.indexOf('valor') !== -1) {
      return { id: 'nubank_account', label: 'Nubank (Conta CSV)', isCard: false };
    }
    if (joined.indexOf('data lancamento') !== -1 && joined.indexOf('saldo') !== -1) {
      return { id: 'inter', label: 'Banco Inter (CSV)', isCard: false };
    }
    if (joined.indexOf('documento') !== -1 && joined.indexOf('lancamento') !== -1) {
      return { id: 'itau', label: 'Itaú / Tradicional (CSV)', isCard: false };
    }
    if (joined.indexOf('historico') !== -1 && joined.indexOf('saldo') !== -1) {
      return { id: 'bradesco_bb', label: 'Bradesco / BB (CSV)', isCard: false };
    }
    return { id: 'generic_csv', label: 'CSV Bancário (Detecção automática)', isCard: false };
  }

  function findColIndex(headersNorm, candidates) {
    for (var i = 0; i < candidates.length; i++) {
      var cand = candidates[i];
      var exact = headersNorm.indexOf(cand);
      if (exact !== -1) return exact;
    }
    for (var j = 0; j < candidates.length; j++) {
      var part = candidates[j];
      for (var k = 0; k < headersNorm.length; k++) {
        if (headersNorm[k].indexOf(part) !== -1) return k;
      }
    }
    return -1;
  }

  function parseCSV(text, manualMap) {
    var lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter(function (l) {
      return l.trim() !== '';
    });
    if (lines.length < 2) {
      return { format: 'CSV', bankLabel: 'CSV vazio', items: [], headers: [], rows: [] };
    }

    var delimiter = detectDelimiter(lines);
    var headerIdx = findHeaderRowIndex(lines, delimiter);
    var headers = splitCSVLine(lines[headerIdx], delimiter);
    var headersNorm = headers.map(normalizeText);
    var preset = detectBankPreset(headersNorm);

    var rawRows = [];
    for (var r = headerIdx + 1; r < lines.length; r++) {
      var row = splitCSVLine(lines[r], delimiter);
      if (row.length >= 2) rawRows.push(row);
    }

    var idxDate = manualMap && manualMap.date >= 0 ? manualMap.date : findColIndex(headersNorm, ['data lancamento', 'data movimentacao', 'data', 'date', 'dt']);
    var idxDesc = manualMap && manualMap.desc >= 0 ? manualMap.desc : findColIndex(headersNorm, ['descricao', 'title', 'titulo', 'estabelecimento', 'historico', 'lancamento', 'movimento', 'memo', 'detalhe']);
    var idxAmount = manualMap && manualMap.amount >= 0 ? manualMap.amount : findColIndex(headersNorm, ['valor', 'amount', 'vlr', 'quantia']);
    var idxCredit = findColIndex(headersNorm, ['credito', 'entrada', 'receita']);
    var idxDebit = findColIndex(headersNorm, ['debito', 'saida', 'despesa']);
    var idxType = findColIndex(headersNorm, ['tipo', 'natureza', 'operacao', 'd/c']);
    var idxId = findColIndex(headersNorm, ['identificador', 'fitid', 'id', 'codigo']);
    var idxCat = findColIndex(headersNorm, ['categoria', 'category']);

    var items = [];
    var needsMapping = (idxDate === -1 || idxDesc === -1 || (idxAmount === -1 && idxCredit === -1 && idxDebit === -1));

    if (!needsMapping) {
      rawRows.forEach(function (cols) {
        var dt = parseDateISO(cols[idxDate]);
        var desc = (cols[idxDesc] || '').trim();
        if (!dt || !desc) return;

        var type = 'expense';
        var amount = NaN;

        if (idxAmount !== -1) {
          var v = parseNumber(cols[idxAmount]);
          if (isNaN(v) || v === 0) return;

          if (preset.id === 'nubank_card') {
            // Na fatura Nubank CSV: valores positivos são compras (despesas); negativos são pagamentos/estornos
            if (v > 0) {
              type = 'expense';
              amount = v;
            } else {
              type = 'income';
              amount = Math.abs(v);
            }
          } else {
            if (idxType !== -1) {
              var tNorm = normalizeText(cols[idxType]);
              if (tNorm === 'c' || tNorm.indexOf('cred') !== -1 || tNorm.indexOf('entrad') !== -1) type = 'income';
              else if (tNorm === 'd' || tNorm.indexOf('deb') !== -1 || tNorm.indexOf('said') !== -1) type = 'expense';
              else type = v < 0 ? 'expense' : 'income';
            } else {
              type = v < 0 ? 'expense' : 'income';
            }
            amount = Math.abs(v);
          }
        } else {
          var cred = idxCredit !== -1 ? parseNumber(cols[idxCredit]) : NaN;
          var deb = idxDebit !== -1 ? parseNumber(cols[idxDebit]) : NaN;
          if (!isNaN(cred) && cred > 0) {
            type = 'income';
            amount = cred;
          } else if (!isNaN(deb) && deb !== 0) {
            type = 'expense';
            amount = Math.abs(deb);
          } else {
            return;
          }
        }

        items.push({
          date: dt,
          description: desc,
          amount: amount,
          type: type,
          externalId: idxId !== -1 ? (cols[idxId] || '').trim() : '',
          rawCategory: idxCat !== -1 ? (cols[idxCat] || '').trim() : '',
          sourceIsCard: preset.isCard
        });
      });
    }

    return {
      format: 'CSV',
      bankLabel: preset.label,
      items: items,
      needsMapping: needsMapping,
      headers: headers,
      rawRows: rawRows,
      detectedMap: { date: idxDate, desc: idxDesc, amount: idxAmount }
    };
  }

  function parsePastedText(text) {
    var lines = String(text || '').replace(/\r\n/g, '\n').split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    var items = [];
    var curYear = String(new Date().getFullYear());

    lines.forEach(function (line) {
      var dateMatch = line.match(/(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}(?:[-/]\d{2,4})?)/);
      if (!dateMatch) return;

      var withoutDate = line.replace(dateMatch[0], ' ');
      var amtMatches = withoutDate.match(
        /(?:[+-]\s*R\$\s*|R\$\s*[+-]\s*|[+-]\s*|R\$\s*)?(?:(?:\d{1,3}(?:\.\d{3})+|\d+),\d{2}|(?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2})(?:\s*[DC])?|(?:[+-]\s*R\$\s*|R\$\s*[+-]\s*|[+-]|R\$)\s*\d+(?:\s*[DC])?/gi
      );
      if (!amtMatches || !amtMatches.length) return;

      var dt = parseDateISO(dateMatch[1], curYear);
      var rawAmt = amtMatches[amtMatches.length - 1];
      var amtVal = parseNumber(rawAmt);
      if (!dt || isNaN(amtVal) || amtVal === 0) return;

      var desc = withoutDate
        .replace(rawAmt, '')
        .replace(/^[\s\-–•|;]+|[\s\-–•|;]+$/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!desc) desc = 'Lançamento importado';

      var normD = normalizeText(desc);
      var isExplicitIncome = amtVal > 0 && (
        /\+/.test(rawAmt) ||
        /[cC]$/.test(rawAmt.trim()) ||
        /(pix recebido|ted recebida|salario|rendimento|reembolso|deposito|estorno)/.test(normD)
      );
      var type = amtVal < 0 ? 'expense' : (isExplicitIncome ? 'income' : 'expense');

      items.push({
        date: dt,
        description: desc,
        amount: Math.abs(amtVal),
        type: type,
        externalId: '',
        rawCategory: '',
        sourceIsCard: false
      });
    });

    return {
      format: 'TEXTO',
      bankLabel: 'Texto colado (extrato/fatura)',
      items: items
    };
  }

  function findCustomCategoryMatch(normText, list) {
    if (!Array.isArray(list) || !list.length) return '';
    for (var i = 0; i < list.length; i++) {
      var name = typeof list[i] === 'string' ? list[i] : (list[i] && list[i].name);
      var normName = normalizeText(name);
      if (!normName || normName === 'outros' || normName.length < 4) continue;
      if (normText.indexOf(normName) !== -1) return name;
      var words = normName.split(' ').filter(function (w) { return w.length >= 4 && w !== 'para'; });
      if (words.length && words.every(function (w) { return normText.indexOf(w) !== -1; })) {
        return name;
      }
    }
    return '';
  }

  function hasCategory(list, catName) {
    if (!Array.isArray(list) || !list.length) return true;
    var target = normalizeText(catName);
    return list.some(function (c) {
      var n = typeof c === 'string' ? c : (c && c.name);
      return normalizeText(n) === target;
    });
  }

  function suggestCategory(description, type, rawCategory, customCats) {
    var norm = normalizeText(description + ' ' + (rawCategory || ''));
    var avail = customCats
      ? (type === 'income' ? customCats.income : customCats.expense)
      : null;

    var customHit = findCustomCategoryMatch(norm, avail);
    if (customHit) return customHit;

    var pick = '';
    if (type === 'income') {
      if (/(salario|pro labore|pro-labore|folha|remuneracao|13o|adiantamento salarial)/.test(norm)) pick = 'Salário';
      else if (/(freela|freelance|consultoria|nota fiscal|servico)/.test(norm)) pick = 'Freelance';
      else if (/(rendimento|dividendo|jcp|cdb|tesouro|fii|juros|resgate)/.test(norm)) pick = 'Investimentos';
      else if (/(reembolso|estorno|devolucao|cashback)/.test(norm)) pick = 'Reembolso';
      else pick = 'Outros';
      return hasCategory(avail, pick) ? pick : 'Outros';
    }

    if (/(aluguel|condominio|iptu|energia|luz|enel|cemig|copel|celesc|agua|sabesp|sanepar|comgas|gas|internet|vivo|claro|tim|oi|residencia|casa)/.test(norm)) pick = 'Moradia';
    else if (/(mercado|supermercado|hipermercado|atacadao|assai|carrefour|pao de acucar|hortifruti|padaria|acougue|ifood|rappi|ubereats|ze delivery|restaurante|lanchonete|cafe|cafeteria|burger|mcdonald|pizza|sushi|alimentacao)/.test(norm)) pick = 'Alimentação';
    else if (/(uber|99app|99 pop|cabify|taxi|posto|combustivel|gasolina|etanol|shell|ipiranga|estacionamento|pedagio|sem parar|veloe|metro|onibus|bilhete|passagem|azul|gol|latam|transporte)/.test(norm)) pick = 'Transporte';
    else if (/(farmacia|drogaria|droga raia|drogasil|pague menos|panvel|hospital|clinica|laboratorio|fleury|exame|medico|dentista|psicolog|terapia|academia|smart fit|bluefit|yoga|pilates|unimed|amil|sulamerica|saude)/.test(norm)) pick = 'Saúde';
    else if (/(livro|livraria|saraiva|udemy|alura|rocketseat|coursera|hotmart|faculdade|universidade|escola|curso|ingles|papelaria|educacao)/.test(norm)) pick = 'Estudos';
    else if (/(netflix|spotify|youtube|icloud|prime video|disney|max|hbo|globoplay|adobe|chatgpt|openai|microsoft|canva|assinatura)/.test(norm)) pick = 'Assinaturas';
    else if (/(cinema|ingresso|teatro|show|bar|pub|chopp|viagem|hotel|airbnb|booking|steam|playstation|xbox|nintendo|lazer)/.test(norm)) pick = 'Lazer';
    else if (rawCategory) {
      var rc = normalizeText(rawCategory);
      if (rc.indexOf('restaur') !== -1 || rc.indexOf('supermerc') !== -1) pick = 'Alimentação';
      else if (rc.indexOf('transp') !== -1) pick = 'Transporte';
      else if (rc.indexOf('saude') !== -1) pick = 'Saúde';
      else if (rc.indexOf('casa') !== -1 || rc.indexOf('morad') !== -1) pick = 'Moradia';
      else if (rc.indexOf('educ') !== -1) pick = 'Estudos';
      else if (rc.indexOf('lazer') !== -1) pick = 'Lazer';
    }
    if (!pick) pick = 'Outros';
    return hasCategory(avail, pick) ? pick : 'Outros';
  }

  function isLikelyBillPaymentOrInternal(item) {
    var norm = normalizeText(item.description);
    if (/(pagamento de fatura|pagamento fatura|pagto fatura|fatura cartao|pagamento efetuado.*fatura|fatura nubank|fatura inter|fatura itau)/.test(norm)) {
      return true;
    }
    if (item.sourceIsCard && item.type === 'income' && /(pagamento recebido|pagto recebido)/.test(norm)) {
      return true;
    }
    if (/(resgate automatico|aplicacao automatica|dinheiro guardado|caixinha|cofrinho|porquinho)/.test(norm)) {
      return true;
    }
    return false;
  }

  function isDuplicateItem(item, existingTransactions) {
    var normDesc = normalizeText(item.description);
    return (existingTransactions || []).some(function (tx) {
      if (item.externalId && tx.externalId && item.externalId === tx.externalId) {
        return true;
      }
      if (tx.date === item.date && Math.abs((Number(tx.amount) || 0) - item.amount) < 0.01 && tx.type === item.type) {
        var txNorm = normalizeText(tx.description);
        if (txNorm === normDesc || txNorm.indexOf(normDesc.slice(0, 14)) !== -1 || normDesc.indexOf(txNorm.slice(0, 14)) !== -1) {
          return true;
        }
      }
      return false;
    });
  }

  function enrichItems(items, existingTransactions, customCats) {
    return (items || []).map(function (it, idx) {
      var billPay = isLikelyBillPaymentOrInternal(it);
      var dup = isDuplicateItem(it, existingTransactions);
      var category = suggestCategory(it.description, it.type, it.rawCategory, customCats);
      return {
        index: idx,
        date: it.date,
        description: it.description,
        amount: Number(it.amount.toFixed(2)),
        type: it.type,
        category: category,
        externalId: it.externalId || '',
        isBillPayment: billPay,
        isDuplicate: dup,
        selected: !billPay && !dup
      };
    });
  }

  function detectAndParse(text, fileName, manualMap) {
    var lower = String(fileName || '').toLowerCase();
    if (lower.endsWith('.ofx') || /<OFX>|<STMTTRN>/i.test(text)) {
      return parseOFX(text);
    }
    return parseCSV(text, manualMap);
  }

  global.PrumoBankImport = {
    decodeFileBuffer: decodeFileBuffer,
    detectAndParse: detectAndParse,
    parseCSV: parseCSV,
    parsePastedText: parsePastedText,
    enrichItems: enrichItems
  };
})(window);
