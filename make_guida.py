"""Crea la guida PDF a pagina piena. Uso: python3 guida/make_guida.py"""
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (BaseDocTemplate, Frame, PageTemplate, Paragraph, Spacer, Table, TableStyle,
                                KeepTogether, PageBreak)

pdfmetrics.registerFont(TTFont('DV', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
pdfmetrics.registerFont(TTFont('DVB', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'))
pdfmetrics.registerFontFamily('DV', normal='DV', bold='DVB', italic='DV', boldItalic='DVB')

INK = colors.HexColor('#1b1f27')
MUTED = colors.HexColor('#5d6676')
ACC = colors.HexColor('#1971c2')
GREEN = colors.HexColor('#2b8a3e')
RED = colors.HexColor('#c92a2a')
LINE = colors.HexColor('#d8dde5')
SOFT = colors.HexColor('#eef3fb')
WARNB = colors.HexColor('#fff4db')

W, H = A4
M = 14 * mm
body = ParagraphStyle('b', fontName='DV', fontSize=10.9, leading=15.1, textColor=INK)
small = ParagraphStyle('s', parent=body, fontSize=9.4, leading=13, textColor=MUTED)
h1 = ParagraphStyle('h1', parent=body, fontName='DVB', fontSize=24, leading=29, textColor=INK, spaceAfter=3)
sub = ParagraphStyle('sub', parent=body, fontSize=12, leading=16, textColor=MUTED, spaceAfter=8)
h2 = ParagraphStyle('h2', parent=body, fontName='DVB', fontSize=15, leading=19, textColor=ACC, spaceBefore=12, spaceAfter=5)
stepT = ParagraphStyle('st', parent=body, fontName='DVB', fontSize=11.6, leading=15)
num = ParagraphStyle('n', parent=body, fontName='DVB', fontSize=15, leading=18, textColor=colors.white, alignment=1)
code = ParagraphStyle('c', parent=body, fontName='DV', fontSize=9.2, leading=12.5, backColor=colors.HexColor('#f1f3f5'), borderPadding=(3, 4, 3, 4), textColor=INK)
bul = ParagraphStyle('bul', parent=body, leftIndent=12, bulletIndent=0, spaceAfter=2)

FW = W - 2 * M


def P(t, s=body):
    return Paragraph(t, s)


def bullets(items, style=bul):
    return [Paragraph(t, style, bulletText='•') for t in items]


def step(n, title, lines, color=ACC):
    inner = [P(title, stepT)] + [x if not isinstance(x, str) else P(x) for x in lines]
    box = Table([[P(str(n), num), inner]], colWidths=[11 * mm, FW - 11 * mm - 4 * mm])
    box.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('BACKGROUND', (0, 0), (0, 0), color), ('BOX', (0, 0), (0, 0), 0, color),
        ('TOPPADDING', (0, 0), (0, 0), 3), ('BOTTOMPADDING', (0, 0), (0, 0), 6),
        ('LEFTPADDING', (1, 0), (1, 0), 8), ('RIGHTPADDING', (1, 0), (1, 0), 2), ('TOPPADDING', (1, 0), (1, 0), 0),
    ]))
    outer = Table([[box]], colWidths=[FW])
    outer.setStyle(TableStyle([('BOX', (0, 0), (-1, -1), 0.6, LINE), ('LEFTPADDING', (0, 0), (-1, -1), 6), ('RIGHTPADDING', (0, 0), (-1, -1), 6),
                               ('TOPPADDING', (0, 0), (-1, -1), 7), ('BOTTOMPADDING', (0, 0), (-1, -1), 7)]))
    return KeepTogether([outer, Spacer(1, 6)])


def note(title, lines, bg=WARNB, edge=colors.HexColor('#f08c00')):
    t = Table([[[P(f'<b>{title}</b>')] + [P(x) if isinstance(x, str) else x for x in lines]]], colWidths=[FW])
    t.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, -1), bg), ('LINEBEFORE', (0, 0), (0, -1), 3, edge),
                           ('LEFTPADDING', (0, 0), (-1, -1), 10), ('RIGHTPADDING', (0, 0), (-1, -1), 8),
                           ('TOPPADDING', (0, 0), (-1, -1), 7), ('BOTTOMPADDING', (0, 0), (-1, -1), 8)]))
    return KeepTogether([t, Spacer(1, 7)])


def table(rows, widths, head=True):
    t = Table([[P(c, small if i else ParagraphStyle('th', parent=small, fontName='DVB', textColor=INK)) for c in r] for i, r in enumerate(rows)], colWidths=widths, repeatRows=1 if head else 0)
    t.setStyle(TableStyle([('GRID', (0, 0), (-1, -1), 0.5, LINE), ('BACKGROUND', (0, 0), (-1, 0), SOFT), ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                           ('TOPPADDING', (0, 0), (-1, -1), 4), ('BOTTOMPADDING', (0, 0), (-1, -1), 4)]))
    return t


def footer(c, d):
    c.saveState()
    c.setFont('DV', 8.5); c.setFillColor(MUTED)
    c.drawString(M, 8 * mm, 'Attività ed eventi · guida di installazione')
    c.drawRightString(W - M, 8 * mm, f'pagina {d.page}')
    c.restoreState()


doc = BaseDocTemplate('/home/claude/attivita-eventi/guida/Guida-Attivita-ed-eventi.pdf', pagesize=A4, leftMargin=M, rightMargin=M, topMargin=M, bottomMargin=16 * mm,
                      title='Attività ed eventi — guida di installazione', author='Claude')
doc.addPageTemplates([PageTemplate(id='p', frames=[Frame(M, 16 * mm, FW, H - M - 16 * mm, leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)], onPage=footer)])

s = []
s += [P('Attività ed eventi', h1), P('Guida per installare l\'app sui due telefoni Android, passo per passo, tutto gratuito.', sub)]

s += [note('Prima di cominciare — cosa è stato provato e cosa no', [
    '<b>Provato (in un browser, con dati salvati sul telefono):</b> calendario mensile, ricorrenze libere, schede evento e luogo, stati (mi interessa / non mi interessa / da valutare / fatto), filtri, viaggi con itinerario, budget e valigia, lettura di testi di locandine, apertura senza rete, esportazione e importazione del backup, protezione contro testi con codice nascosto.',
    '<b>NON provato</b>, perché dal mio ambiente di lavoro la rete esterna è bloccata: sincronizzazione Firebase e regole di sicurezza, accesso con Google, mappa OpenStreetMap, ricerca dei luoghi, lettura delle foto (OCR e Claude), condivisione da Facebook, Instagram e Google Maps. Questi pezzi sono scritti seguendo la documentazione ufficiale, ma al primo avvio vanno controllati con calma. Se qualcosa non va, mandami una foto dello schermo con l\'errore.'])]

s += [P('1 · Come funziona, in breve', h2)]
s += bullets([
    '<b>L\'app</b> è una pagina web installabile (PWA): sul telefono ha la sua icona e si apre a schermo intero. Gira dentro il browser, quindi <b>non può leggere i tuoi file, contatti, messaggi o altre app</b>: vede solo la posizione e le foto che scegli tu.',
    '<b>I dati</b> (luoghi, eventi, viaggi, stati) stanno nel tuo database gratuito Firebase; si aggiornano su tutti e due i telefoni. Solo gli indirizzi Google elencati da te possono leggere e scrivere.',
    '<b>Le foto</b> non vengono conservate: l\'app tiene solo un\'anteprima piccola (senza posizione GPS e dati nascosti). L\'originale resta nella galleria del telefono.',
    '<b>Senza collegare Firebase</b> l\'app funziona lo stesso, ma solo su un telefono e senza sincronizzazione.',
])

s += [P('2 · Prepara il database (una volta sola, dal computer)', h2)]
s += [step(1, 'Crea il progetto Firebase', [
    'Vai su <b>console.firebase.google.com</b> con il tuo account Google → <b>Aggiungi progetto</b> → scegli un nome (es. attivita-eventi) → <b>disattiva Google Analytics</b> → Crea progetto.',
    'Resta sul piano gratuito <b>Spark</b>: non chiede carta e non può generare addebiti (se finisce una quota, il servizio si ferma fino al reset). Non premere mai “Passa a Blaze”.'])]
s += [step(2, 'Attiva l\'accesso con Google', [
    '<b>Authentication</b> → Inizia → scheda <b>Metodo di accesso</b> → Google → Abilita → scegli la tua e-mail di assistenza → Salva.'])]
s += [step(3, 'Crea il database Firestore', [
    '<b>Firestore Database</b> → Crea database → lascia l\'ID <b>(default)</b> → scegli una posizione in Europa (per esempio <b>eur3</b>) → modalità <b>produzione</b> → Crea.',
    '<b>Attenzione:</b> la quota gratuita vale solo per il database “(default)”. Io non ho potuto verificare se ogni posizione europea sia ammessa senza fatturazione: se la console ti chiede di passare a Blaze o di inserire una carta, <b>fermati</b> e scegli un\'altra posizione, oppure scrivimelo.'])]
s += [step(4, 'Incolla le regole di sicurezza', [
    'Firestore → scheda <b>Regole</b> → cancella tutto, incolla il contenuto del file <b>firestore.rules</b> (è nel pacchetto) → <b>Pubblica</b>.',
    'Queste regole dicono: “entra solo chi ha l\'e-mail nell\'elenco famiglia; tutto il resto è vietato”. Il controllo dell\'elenco conta come una lettura in più: con 50.000 letture gratuite al giorno non è un problema per voi due.'])]
s += [step(5, 'Crea l\'elenco della famiglia (il tuo “invito”)', [
    'Firestore → scheda <b>Dati</b> → Avvia raccolta → ID raccolta: <b>config</b> → ID documento: <b>access</b> → campo: <b>emails</b>, tipo <b>array</b>, con due elementi di testo: le due e-mail Google della famiglia, <b>tutte in minuscolo</b>.',
    'Più avanti, dalle Impostazioni dell\'app, chi è già nell\'elenco può aggiungere o togliere altri indirizzi (massimo 6).'])]
s += [step(6, 'Registra l\'app web e copia la configurazione', [
    'Ingranaggio ⚙ → <b>Impostazioni progetto</b> → Le tue app → icona <b>&lt;/&gt;</b> (Web) → scegli un nome → <b>non attivare Hosting</b> → Registra app.',
    'Copia i valori di <b>firebaseConfig</b> e incollali nel file <b>js/config.js</b> dell\'app (apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId). Non sono segreti: la protezione sta nelle regole e nell\'elenco e-mail.'])]

s += [P('3 · Metti l\'app online', h2)]
s += [P('L\'app è fatta di semplici file: va pubblicata su un indirizzo https per poterla installare sul telefono. La strada gratuita che consiglio è <b>GitHub Pages</b>; serve un computer una volta sola.')]
s += [step(7, 'Pubblica con GitHub Pages', [
    'Crea un account su <b>github.com</b> → New repository → nome (es. eventi) → <b>Public</b> → Create.',
    '<b>Add file → Upload files</b>: trascina <b>tutto il contenuto</b> della cartella dell\'app (index.html, sw.js, manifest, cartelle css, js, icons) → Commit changes.',
    '<b>Settings → Pages</b> → Source: Deploy from a branch → branch main, cartella / (root) → Save. Dopo uno o due minuti l\'indirizzo è <b>https://TUONOME.github.io/eventi/</b>.',
    '<b>Non caricare mai</b> nel repository backup, chiavi o dati personali. Il repository è pubblico: chiunque può vedere il <i>codice</i> e la configurazione Firebase, ma <b>non i tuoi dati</b>, protetti dalle regole.'])]
s += [step(8, 'Autorizza l\'indirizzo per l\'accesso Google', [
    'Firebase → Authentication → <b>Impostazioni</b> → <b>Domini autorizzati</b> → Aggiungi dominio: <b>TUONOME.github.io</b> (solo il dominio, senza il resto dell\'indirizzo).'])]

s += [P('4 · Installa sui due telefoni', h2)]
s += [step(9, 'Su ogni telefono Android', [
    'Apri l\'indirizzo con <b>Chrome</b> → menu ⋮ → <b>Installa app</b> (o “Aggiungi a schermata Home”). Apri l\'app dall\'icona → <b>Accedi con Google</b> con il tuo account. Sul secondo telefono fai lo stesso con l\'altro account.',
    'Dopo l\'installazione, “Condividi” da Facebook, Instagram e Google Maps mostra anche <b>Attività ed eventi</b>: il link o il testo arriva direttamente nell\'app.',
    'Se compare “Account non autorizzato”: controlla che l\'e-mail sia nel documento config/access, scritta in minuscolo.'], GREEN)]

s += [P('5 · Privacy e sicurezza: cosa fa l\'app e cosa devi fare tu', h2)]
s += [table([
    ['Protezione', 'Come funziona'],
    ['Nessun accesso al telefono', 'È una PWA nel browser: non ha permessi su file, contatti o SMS. Chiede solo posizione, fotocamera e galleria quando le usi.'],
    ['Solo voi due', 'Accesso con Google + elenco e-mail nelle regole del database. Chi non è in elenco non legge e non scrive nulla.'],
    ['Niente codice nascosto', 'Tutto il testo preso da locandine, link e dal database viene mostrato come semplice testo; i link devono iniziare con https; l\'app può caricare script solo dai servizi elencati (Content-Security-Policy). Provato con titoli contenenti codice e con un link pericoloso: non vengono eseguiti.'],
    ['Dati ripuliti', 'Ogni dato, anche quello letto dal database o da un backup, viene controllato e ripulito prima dell\'uso.'],
    ['Foto', 'Mai salvate in originale. L\'anteprima è ricodificata: sparisce la posizione GPS contenuta nella foto.'],
    ['Posizione e chiave Claude', 'Casa e chiave restano solo sul telefono, mai nel database condiviso.'],
    ['Nessun tracciamento', 'L\'app non contiene pubblicità né statistiche d\'uso.'],
], [FW * 0.27, FW * 0.73])]
s += [Spacer(1, 6)]
s += [P('<b>Cosa devi fare tu (le protezioni più efficaci):</b>')]
s += bullets([
    '<b>Blocco schermo</b> con PIN, impronta o volto su entrambi i telefoni: chi ha il telefono sbloccato vede l\'app e la chiave Claude.',
    '<b>Verifica in due passaggi</b> sui due account Google: è l\'ingresso all\'app e la difesa migliore contro chi indovinasse la password.',
    '<b>Non dare l\'accesso</b> ad altre persone e togli gli indirizzi che non servono più dalle Impostazioni.',
    '<b>Backup</b> ogni tanto da Impostazioni → Esporta backup. Conserva il file in un posto sicuro: contiene tutti i tuoi dati in chiaro.',
    '<b>Chiave Claude</b> (solo se la usi): crea una chiave dedicata, imposta un limite di spesa basso nella Console di Anthropic e revocala se perdi il telefono.',
])

s += [note('I limiti onesti (nessun sistema è a rischio zero)', [
    '• I dati stanno sui server di Google: li vede chi gestisce il progetto Firebase (tu) e, tecnicamente, Google.',
    '• Se qualcuno ottenesse la password del tuo account Google, potrebbe entrare: per questo la verifica in due passaggi.',
    '• OpenStreetMap vede le ricerche e l\'indirizzo IP; con Claude la foto o il testo viene inviato ad Anthropic per essere letto.',
    '• Il caricamento della mappa e del lettore di foto usa librerie di siti esterni (unpkg, jsDelivr) in versione fissa; la mappa è controllata con firma di integrità. Per ridurre ancora il rischio si possono tenere copie dentro l\'app (vedi punto 6).'], bg=colors.HexColor('#fdecec'), edge=RED)]

s += [P('6 · Se qualcosa non va', h2)]
s += [table([
    ['Problema', 'Cosa provare'],
    ['La mappa non compare', 'Serve internet la prima volta. Se continua: scarica Leaflet 1.9.4 e metti <b>leaflet.js</b>, <b>leaflet.css</b> e la cartella <b>images</b> in <b>lib/leaflet/</b> dell\'app, poi ripubblica: l\'app le usa per prime.'],
    ['L\'accesso con Google fallisce', 'Controlla il dominio nei “Domini autorizzati” (punto 8) e di aver attivato Google in Authentication (punto 2). Se il popup è bloccato, l\'app prova da sola un altro metodo.'],
    ['“Account non autorizzato”', 'L\'e-mail non è nell\'elenco o non è in minuscolo (punto 5). Controlla anche di aver pubblicato le regole (punto 4).'],
    ['Non vedo le modifiche dell\'altro telefono', 'Guarda l\'indicatore in alto: “Sincronizzato” è verde. Se è “Offline”, le modifiche partono appena torna la rete.'],
    ['Dopo un aggiornamento vedo la vecchia versione', 'Chiudi l\'app e riaprila due volte: la nuova versione sostituisce la vecchia.'],
    ['La data letta da una foto è sbagliata', 'Succede, soprattutto con locandine grafiche e con l\'OCR gratuito: l\'app ti mostra sempre i dati da controllare prima di salvare.'],
], [FW * 0.30, FW * 0.70])]

s += [P('7 · Costi', h2)]
s += bullets([
    '<b>Tutto gratuito:</b> Firebase piano Spark (1 GiB di dati, 50.000 letture e 20.000 scritture al giorno), GitHub Pages, OpenStreetMap, OCR.',
    '<b>Facoltativo a pagamento:</b> lettura precisa con Claude, con crediti prepagati nella Console per sviluppatori (separata dall\'abbonamento di chat). Stima: circa 0,0004 $ a foto con Haiku 5.5 e circa 0,008 $ con Sonnet 5.5, quindi pochi centesimi al mese. Le cifre sono stime sui prezzi pubblicati.',
    'Le quote e i piani cambiano: ricontrolla le pagine ufficiali di Firebase prima di affidarti a un limite.',
])
s += [Spacer(1, 4), P('Contenuto del pacchetto: index.html, manifest, sw.js, css/, js/, icons/, firestore.rules, tests/ (prove automatiche) e questa guida.', small)]

doc.build(s)
print('guida creata')
