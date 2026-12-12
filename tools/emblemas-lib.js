// Procura de emblemas na TheSportsDB (chave pública gratuita). Usado por api/emblema.js e tools/emblemas.js.
const PAIS = { 'Portugal': ['Portugal'], 'Inglaterra': ['England', 'Wales'], 'Escócia': ['Scotland'], 'Países Baixos': ['Netherlands'], 'Bélgica': ['Belgium'], 'Turquia': ['Turkey'], 'Grécia': ['Greece'], 'Espanha': ['Spain'], 'Itália': ['Italy'], 'Alemanha': ['Germany'], 'França': ['France'], 'Brasil': ['Brazil'], 'Argentina': ['Argentina'], 'Chile': ['Chile'], 'Colômbia': ['Colombia'], 'Peru': ['Peru'], 'Bolívia': ['Bolivia'], 'Equador': ['Ecuador'], 'Japão': ['Japan'], 'Suécia': ['Sweden'], 'Dinamarca': ['Denmark'], 'Finlândia': ['Finland'], 'Noruega': ['Norway'], 'Áustria': ['Austria'], 'Suíça': ['Switzerland'], 'Islândia': ['Iceland'], 'Estónia': ['Estonia'], 'Letónia': ['Latvia'], 'Lituânia': ['Lithuania'], 'Paraguai': ['Paraguay'], 'Coreia do Sul': ['South Korea'], 'Austrália': ['Australia'], 'Estados Unidos': ['United States', 'USA'] };
// nome na app -> nome com que o clube costuma aparecer na TheSportsDB
const ALIAS = { 'Wolves': 'Wolverhampton Wanderers', 'West Brom': 'West Bromwich Albion', 'QPR': 'Queens Park Rangers', 'Hearts': 'Heart of Midlothian', 'Stoke': 'Stoke City', 'Norwich': 'Norwich City', 'Swansea': 'Swansea City', 'Cardiff': 'Cardiff City', 'Preston': 'Preston North End', 'Derby': 'Derby County', 'Hull City': 'Hull City', 'Blackburn': 'Blackburn Rovers', 'Bolton': 'Bolton Wanderers', 'Charlton': 'Charlton Athletic', 'Birmingham': 'Birmingham City', 'Leeds United': 'Leeds United', 'Dundee': 'Dundee FC', 'Falkirk': 'Falkirk', 'Hibernian': 'Hibernian', 'Kilmarnock': 'Kilmarnock', 'Motherwell': 'Motherwell', 'St Mirren': 'St Mirren', 'Aberdeen': 'Aberdeen',
  'Bayern München': 'Bayern Munich', 'Köln': 'FC Koln', 'Mainz 05': 'Mainz', 'Hamburger SV': 'Hamburger', 'Mönchengladbach': 'Borussia Monchengladbach', 'Leverkusen': 'Bayer Leverkusen', 'Freiburg': 'SC Freiburg', 'Augsburg': 'FC Augsburg', 'Hoffenheim': 'TSG Hoffenheim', 'Union Berlin': 'Union Berlin', 'Elversberg': 'SV Elversberg', 'Paderborn': 'SC Paderborn', 'Schalke 04': 'Schalke',
  'Athletic Club': 'Athletic Bilbao', 'Alavés': 'Deportivo Alaves', 'Deportivo': 'Deportivo La Coruna', 'Málaga': 'Malaga', 'Racing Santander': 'Racing Santander', 'Celta Vigo': 'Celta Vigo', 'Rayo Vallecano': 'Rayo Vallecano',
  'Inter': 'Inter Milan', 'Roma': 'AS Roma', 'Lazio': 'Lazio', 'Venezia': 'Venezia', 'AC Milan': 'AC Milan', 'Paris Saint-Germain': 'Paris SG', 'Lyon': 'Olympique Lyonnais', 'Marseille': 'Marseille', 'Monaco': 'AS Monaco', 'Lille': 'Lille', 'Nice': 'Nice', 'Paris FC': 'Paris FC',
  'Sporting': 'Sporting CP', 'Braga': 'SC Braga', 'Santa Clara': 'Santa Clara', 'Estrela Amadora': 'Estrela da Amadora', 'Marítimo': 'Maritimo', 'Nacional': 'CD Nacional', 'Vitória SC': 'Vitoria Guimaraes', 'Casa Pia': 'Casa Pia', 'Famalicão': 'Famalicao', 'Académico Viseu': 'Academico de Viseu', 'Alverca': 'Alverca', 'Arouca': 'Arouca', 'Moreirense': 'Moreirense', 'Gil Vicente': 'Gil Vicente', 'Rio Ave': 'Rio Ave', 'Estoril': 'Estoril',
  'Sparta Roterdão': 'Sparta Rotterdam', 'AZ': 'AZ Alkmaar', 'PSV': 'PSV Eindhoven', 'NEC': 'NEC Nijmegen', 'Utrecht': 'FC Utrecht', 'Twente': 'FC Twente', 'Groningen': 'FC Groningen', 'Heerenveen': 'SC Heerenveen', 'Telstar': 'Telstar', 'Cambuur': 'SC Cambuur', 'Willem II': 'Willem II', 'ADO Den Haag': 'ADO Den Haag', 'Excelsior': 'Excelsior Rotterdam', 'PEC Zwolle': 'PEC Zwolle', 'Go Ahead Eagles': 'Go Ahead Eagles', 'Fortuna Sittard': 'Fortuna Sittard',
  'Standard Liège': 'Standard Liege', 'Union SG': 'Union Saint-Gilloise', 'OH Leuven': 'Oud-Heverlee Leuven', 'Antwerp': 'Royal Antwerp', 'Mechelen': 'KV Mechelen', 'Gent': 'KAA Gent', 'Genk': 'KRC Genk', 'Beveren': 'Beveren', 'La Louvière': 'La Louviere', 'Zulte Waregem': 'Zulte Waregem', 'Kortrijk': 'KV Kortrijk', 'Sint-Truiden': 'Sint-Truidense', 'Westerlo': 'Westerlo', 'Charleroi': 'Charleroi', 'Lommel': 'Lommel',
  'AEK Atenas': 'AEK Athens', 'Aris': 'Aris Thessaloniki', 'Volos': 'Volos', 'Iraklis': 'Iraklis', 'OFI': 'OFI Crete', 'PAOK': 'PAOK', 'Panathinaikos': 'Panathinaikos', 'Olympiacos': 'Olympiacos', 'Atromitos': 'Atromitos', 'Levadiakos': 'Levadiakos', 'Asteras Tripolis': 'Asteras Tripolis', 'Kifisia': 'Kifisia', 'Kalamata': 'Kalamata', 'Panetolikos': 'Panetolikos',
  'Başakşehir': 'Istanbul Basaksehir', 'Eyüpspor': 'Eyupspor', 'Gaziantep': 'Gaziantep', 'Rizespor': 'Caykur Rizespor', 'Çorum FK': 'Corum', 'Amedspor': 'Amed', 'Gençlerbirliği': 'Genclerbirligi', 'Göztepe': 'Goztepe', 'Kasımpaşa': 'Kasimpasa', 'Kocaelispor': 'Kocaelispor', 'Erzurumspor': 'Erzurumspor', 'Samsunspor': 'Samsunspor', 'Alanyaspor': 'Alanyaspor', 'Konyaspor': 'Konyaspor', 'Trabzonspor': 'Trabzonspor', 'Fenerbahçe': 'Fenerbahce', 'Beşiktaş': 'Besiktas',
  'AGF': 'Aarhus', 'FC København': 'FC Copenhagen', 'OB': 'Odense', 'Brøndby': 'Brondby', 'SønderjyskE': 'Sonderjyske', 'Nordsjælland': 'Nordsjaelland', 'Randers': 'Randers FC', 'Viborg': 'Viborg', 'Silkeborg': 'Silkeborg', 'Lyngby': 'Lyngby',
  'Häcken': 'Hacken', 'Malmö FF': 'Malmo FF', 'Örgryte': 'Orgryte', 'Djurgården': 'Djurgarden', 'Västerås': 'Vasteras', 'Mjällby': 'Mjallby', 'Brommapojkarna': 'Brommapojkarna', 'Elfsborg': 'Elfsborg', 'Sirius': 'Sirius', 'GAIS': 'GAIS', 'Degerfors': 'Degerfors', 'Halmstad': 'Halmstad', 'Kalmar': 'Kalmar', 'Hammarby': 'Hammarby', 'AIK': 'AIK', 'IFK Göteborg': 'IFK Goteborg',
  'HJK': 'HJK Helsinki', 'Gnistan': 'Gnistan', 'KuPS': 'KuPS', 'VPS': 'VPS Vaasa', 'AC Oulu': 'AC Oulu', 'Inter Turku': 'Inter Turku',
  'Atlético-MG': 'Atletico Mineiro', 'Athletico-PR': 'Athletico Paranaense', 'Grêmio': 'Gremio', 'São Paulo': 'Sao Paulo', 'Vitória': 'Vitoria', 'Internacional': 'Internacional', 'RB Bragantino': 'Red Bull Bragantino', 'Remo': 'Clube do Remo', 'Vasco da Gama': 'Vasco da Gama', 'Mirassol': 'Mirassol', 'Chapecoense': 'Chapecoense',
  'Racing Club': 'Racing Club', 'Unión': 'Union Santa Fe', 'Tigre': 'Tigre', 'Instituto': 'Instituto', 'Estudiantes de La Plata': 'Estudiantes La Plata', 'Estudiantes de Río Cuarto': 'Estudiantes Rio Cuarto', 'Central Córdoba (SdE)': 'Central Cordoba', 'Gimnasia y Esgrima (Mendoza)': 'Gimnasia Mendoza', 'Gimnasia y Esgrima La Plata': 'Gimnasia La Plata', 'Vélez Sarsfield': 'Velez Sarsfield', "Newell's Old Boys": "Newells Old Boys", 'Independiente Rivadavia': 'Independiente Rivadavia', 'Huracán': 'Huracan', 'Lanús': 'Lanus', 'Deportivo Riestra': 'Deportivo Riestra', 'Barracas Central': 'Barracas Central',
  'Ñublense': 'Nublense', 'Universidad Católica': 'Universidad Catolica', 'Unión La Calera': 'Union La Calera', "O'Higgins": "O'Higgins", 'Deportes Limache': 'Limache',
  'Junior': 'Atletico Junior', 'Santa Fe': 'Independiente Santa Fe', 'Alianza': 'Alianza Petrolera', 'Fortaleza': 'Fortaleza CEIF', 'América de Cali': 'America de Cali', 'Atlético Nacional': 'Atletico Nacional', 'Boyacá Chicó': 'Boyaca Chico', 'Águilas Doradas': 'Aguilas Doradas', 'Cúcuta Deportivo': 'Cucuta Deportivo', 'Internacional de Bogotá': 'Internacional de Bogota', 'Jaguares': 'Jaguares de Cordoba',
  'FBC Melgar': 'Melgar', 'Universitario de Deportes': 'Universitario', 'Alianza Atlético': 'Alianza Atletico', 'Atlético Grau': 'Atletico Grau', 'Cusco FC': 'Cusco', 'Sport Boys': 'Sport Boys', 'Los Chankas': 'Los Chankas', 'Juan Pablo II College': 'Juan Pablo II', 'ADT Tarma': 'ADT',
  'Bolívar': 'Bolivar', 'Always Ready': 'Always Ready', 'The Strongest': 'The Strongest', 'Universitario de Vinto': 'Universitario de Vinto', 'Gualberto Villarroel SJ': 'Gualberto Villarroel', 'San Antonio Bulo Bulo': 'San Antonio Bulo Bulo', 'Nacional Potosí': 'Nacional Potosi', 'Real Potosí': 'Real Potosi',
  'Delfin SC': 'Delfin', 'Tecnico Universitario': 'Tecnico Universitario', 'Mushuc Runa SC': 'Mushuc Runa', 'Orense SC': 'Orense', 'Manta FC': 'Manta',
  'Yokohama F. Marinos': 'Yokohama F Marinos', 'JEF United Chiba': 'JEF United', 'V-Varen Nagasaki': 'V-Varen Nagasaki', 'Mito HollyHock': 'Mito Hollyhock', 'Tokyo Verdy': 'Tokyo Verdy', 'FC Tokyo': 'FC Tokyo', 'Cerezo Osaka': 'Cerezo Osaka' };
const fold = (s) => String(s).replace(/ø/gi, 'o').replace(/æ/gi, 'ae').replace(/ß/g, 'ss').replace(/ł/gi, 'l').replace(/ı/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '');
const norm = (s) => fold(s).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\b(fc|cf|sc|cd|ac|afc|club|de|da|do|the)\b/g, ' ').replace(/\s+/g, ' ').trim();
function variantes(nome) {
  const base = ALIAS[nome] || nome;
  const v = [base, fold(base), nome, fold(nome), fold(nome).replace(/^(FC|AC|SC|CD|AFC)\s+/i, '')];
  const seen = new Set(); return v.map((x) => x.trim()).filter((x) => x.length > 1 && !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase())).slice(0, 4);
}
// escolhe a melhor equipa de futebol da lista; devolve null se não houver correspondência segura
function escolher(lista, nome, pais) {
  const q = new Set(variantes(nome).map(norm)); const cs = PAIS[pais] || []; let best = null, bs = 0;
  for (const x of lista || []) {
    if (x.strSport !== 'Soccer' || !x.strBadge) continue;
    const n = norm(x.strTeam || ''), alts = String(x.strTeamAlternate || '').split(',').map(norm);
    let s = 0;
    if (q.has(n)) s += 5; else if ([...q].some((k) => k && (n.includes(k) || k.includes(n)) && Math.min(n.length, k.length) >= 4)) s += 2; else if (alts.some((a) => q.has(a))) s += 4;
    if (cs.length && cs.includes(x.strCountry)) s += 3; else if (cs.length && x.strCountry) s -= 3;
    if (s > bs) { bs = s; best = x; }
  }
  return bs >= 5 ? best : null;
}
async function procurar(nome, pais, fetchFn = fetch) {
  let ok = false;
  for (const t of variantes(nome)) {
    const r = await fetchFn('https://www.thesportsdb.com/api/v1/json/123/searchteams.php?t=' + encodeURIComponent(t), { headers: { accept: 'application/json' } });
    if (!r.ok) throw new Error('http ' + r.status);
    ok = true; const j = await r.json(); const e = escolher((j && j.teams) || [], nome, pais);
    if (e) return e.strBadge + '/small';
  }
  return ok ? '' : null;
}
module.exports = { PAIS, ALIAS, fold, norm, variantes, escolher, procurar };
