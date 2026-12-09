/*
  Bløff-ordboka • 200 nye ord
  Kan brukes alene eller lastes etter den opprinnelige ordlista.
  Kilde til bearbeidede betydninger: Bokmålsordboka, Språkrådet og
  Universitetet i Bergen, https://ordbokene.no/ (CC BY 4.0)
  https://creativecommons.org/licenses/by/4.0/
  Valgfritt: const [ord, forklaring] = window.trekkBlofford()
  Kall funksjonen én gang per nytt ord hos spillverten.
*/
;(() => {
  const nye = `
degn|Gammel betegnelse på klokkeren i en kirke
landauer|Firehjuls vogn med kalesje som trekkes av to hester
mitra|Høy og spiss lue som brukes av biskoper
støpul|Lite frittstående klokketårn ved en kirke
jugle|Pynte noe så overdådig at det virker smakløst
galleeple|Utvekst på et blad som skyldes en snylter
tinte|Larve av en bendelorm
hire|Være slapp og sitte og døse
tympanon|Trekantet felt over en inngang eller et vindu
inkurie|Feil som skyldes at man har glemt eller oversett noe
sjanghaie|Få sjøfolk om bord som mannskap ved hjelp av list eller tvang
ruff|Overbygg på et fartøy der mannskapet har felles oppholdsrom
baluster|En av de utbuede stolpene som bærer håndlisten i et rekkverk
eling|Kortvarig regnbyge
protesjé|Person som får hjelp og støtte av en innflytelsesrik beskytter
kolofon|Tekst i en bok som opplyser om blant annet trykkested og opplag
skantile|Renne som tar imot møkk bak kuene i et fjøs
liktor|Livvakt for en høytstående embetsmann i det gamle Roma
sujett|Motiv som en kunstner tar for seg i et verk
palimpsest|Håndskrift der gammel tekst er fjernet for å gi plass til ny
klogge|Sko eller støvel med såle av tre
bukolisk|Som skildrer livet som gjeter på en idyllisk måte
doge|Tittel på statsoverhodet i de gamle republikkene Venezia og Genova
oldermann|Lederen for et håndverkslaug
ekserpere|Hente ut sitater eller utdrag fra et skriftlig materiale
stola|Bredt bånd som en prest bærer over skuldrene
gamasje|Plagg som dekker ankelen og nedre del av leggen
pert|Tau som sjøfolk står på når de arbeider med seilene
kause|Metallring som hindrer slitasje på innsiden av en tauløkke
marsk|Flatt og fruktbart kystland dannet av leire som havet har avsatt
bonitere|Vurdere hvor godt jord eller skog egner seg for vekst
skåk|En av de to stengene som forbinder en vogn med hestens sele
fantast|Person som drømmer seg bort fra virkeligheten
dall|Lite kar av trestaver med lokk og hank
byrette|Gradert glassrør som måler opp små mengder væske
impresario|Person som skaffer oppdrag til artister og planlegger opptredener
vigil|Våken og på vakt
koss|Haug av isstykker som har frosset sammen
tornister|Gammeldags ryggsekk brukt av soldater
syftesok|Gammel merkedag som faller på 2. juli
lagg|Spor i stavene på et trekar der bunnen er felt inn
bivåne|Være til stede og se noe skje
hildring|Synsbedrag der et fjernt landskap ser ut til å sveve i lufta
polisk|Lur på en underfundig måte
frappere|Gjøre så sterkt inntrykk på noen at de blir forbløffet
kediv|Tittel på herskeren i Egypt fra 1867 til 1914
lapsus|Glipp som skyldes at man er uoppmerksom eller glemsk
vindisere|Kreve tilbake en eiendel som urettmessig er havnet hos noen andre
iktus|Stavelse som får trykk i rytmen i et vers
refektorium|Rommet der beboerne i et kloster spiser sammen
pasje|Ung mann som var i tjeneste hos en fyrste i middelalderen
søkn|Vanlig arbeidsdag til forskjell fra en helligdag
lakune|Hull i en tekst der en del mangler
palmere|Skjule en gjenstand i håndflaten under et trylletriks
valbjerk|Bjørk med bølgete mønster i veden som brukes til møbler
prekludere|Få et rettskrav til å falle bort
nupereller|Blonder laget av små knuter på en tråd
akribi|Stor nøyaktighet i vitenskapelig arbeid
perennere|Overleve vinteren og vokse videre neste år
laup|Rund eller avlang eske med bærehåndtak på lokket
servitutt|Begrensning i hvordan eieren kan råde over en eiendom
sjalupp|Båt som fraktet folk mellom land og større skip
samse|Legge ting hulter til bulter uten å sortere dem
galimatias|Prat som ikke gir mening
dagsing|Aksjon der ansatte setter ned arbeidstempoet under lønnsforhandlinger
kogle|Trollbinde noen med magi
ørtug|Nordisk enhet for både penger og vekt i middelalderen
obskurant|Person som motarbeider opplysning og fri tenkning
bismer|Vekt med stang og lodd der varen kan henges på en krok
dilettant|Person som gir seg i kast med noe uten å ha fagkunnskapen
tistret|Tynt og glissent, gjerne om hår
kogge|Bredt handelsskip med høye sider brukt av hanseatene
fnokk|Dusk av fine hår på frukten til blant annet løvetann
hyfe|En av de tynne trådene som en sopp består av
diksel|Hammer med en liten øks på tvers som ble brukt til å lage tønner
lale|Synge til noen så det nesten høres ut som rop
timbal|Postei stekt i vannbad i en liten og høy form
lorgnett|Briller uten stenger som klemmes fast på neseryggen
musselin|Tynt og mykt stoff som ofte veves av bomull
varpe|Flytte en båt ved å trekke inn et tau som er festet lenger framme
siselere|Lage fine mønstre i overflaten på metall
seraf|Himmelsk vesen med seks vinger i Det gamle testamentet
jeremiade|Langvarig klaging og jamring
kral|Inngjerdet landsby i Sør-Afrika med plass til buskapen i midten
akrostikon|Vers der forbokstavene i linjene danner et ord når de leses nedover
halegatt|Åpning som en trosse løper gjennom på et fartøy
portiko|Overbygd inngangsparti der taket hviler på søyler
vederkvege|Gi noen nye krefter eller nytt mot
batist|Lett og fint stoff som opprinnelig ble laget av lin
kvestor|Gammel tittel på den som ledet regnskapsarbeidet ved et universitet
paginere|Sette sidetall på et dokument
båke|Fast sjømerke med et stort merke på toppen som viser leia
fustasje|Fat eller tønne til lagring og frakt av varer
prokura|Fullmakt til blant annet å undertegne dokumenter på andres vegne
nuntius|Pavens diplomatiske utsending
tonsur|Barbert felt på hodet til en munk eller prest
lodje|Russisk fraktebåt som ble brukt på elver og langs kysten
fehirde|Embetsmann som forvaltet penger og verdier i middelalderen
kaup|Et særlig godt kjøp eller bytte
krås|Del av fuglemagen der sterke muskler knuser maten
frenesi|Voldsomt raseri som grenser til vanvidd
klakør|Person som fikk betalt for å applaudere i teateret
usus|Den måten folk vanligvis bruker språket på
navar|Håndbor som særlig brukes til å lage hull i tre
passiar|Uformell prat mellom folk
vegn|Redskap til å fange fisk med
høvre|Del av hesteselen som holder draget oppe
klyss|Hull med jernfôring i skipssiden for tau eller kjetting
monstrans|Beholder som brukes til å vise fram nattverdsbrødet i den katolske kirken
barkasse|Stor lettbåt som hører til et skip
gelenk|Den oppoverbuede delen midt under en skosåle
vesir|Høytstående embetsmann i et eldre islamsk rike
parveny|Person som nylig har kommet til penger og fått høyere sosial status
kvader|Naturstein som er hogd til en firkantet blokk
pilaster|Flat søyle som stikker litt ut fra en murvegg
litani|Bønn der prest og menighet veksler på å lese eller synge
drottsete|Person som hadde ansvaret for kongens hushold i norrøn tid
passus|Kort avsnitt i en tekst
rirkule|Rund og knudrete utvekst på en trestamme
knurve|Klemme noe sammen så det blir skrukkete
terrin|Stor serveringsbolle med lokk og hanker
skjeppe|Gammelt mål for korn som etter hvert tilsvarte rundt 17,5 liter
spuns|Tapp av tre som tetter hullet i ei tønne
galeas|Seilfartøy med to master der den fremste er høyest
båe|Skjult skjær som bølgene bryter over
etasjere|Lite hyllemøbel til å stille ut små gjenstander på
krustade|Lite skålformet bakverk fylt med stuing
prelat|Geistlig med høy rang i kirken
frivol|Lettsindig på en måte som bryter med det anstendige
tresse|Silkebånd med innvevde tråder av gull eller sølv
valke|Bearbeide vått ullstoff slik at det blir tettere
sikling|Tynn stålplate med skarp kant til å glatte treverk med
taffia|Type rom som blant annet lages av melasse
heiti|Poetisk erstatning for et hverdagsord i norrøn diktning
kaliko|Tett bomullsstoff som gjerne har store mønstre i flere farger
trøys|Bolle til væske, gjerne med tut og håndtak
transjere|Skjære kjøtt i skiver ved spisebordet
aspik|Klar gelé laget av kraft fra fisk eller kjøtt
gevant|Løstsittende klesplagg med mange folder
pleonasme|Uttrykk der flere ord gjentar det samme meningsinnholdet
rauk|Kornbånd stilt mot hverandre for å tørke
desavuere|Ta avstand fra det noen har sagt eller gjort
metonymi|Språkgrep der man for eksempel sier «lese Ibsen» om å lese verkene hans
tulupp|Lang gammeldags frakk med pelsfôr
herold|Budbringer ved hoffet i riddertiden
krinoline|Stativ av spiler som holder et skjørt utspent
inkunabel|Bok fra den aller første tiden da man trykte bøker
volutt|Spiralformet utsmykning som blant annet finnes på søyler
forsire|Pynte noe med ornamenter
fraternisere|Omgås på vennskapelig fot med folk på motstandersiden
intarsia|Dekor der biter av ulike treslag danner et mønster i et møbel
portemone|Liten pung til penger
kannik|Medlem av rådet av geistlige ved en domkirke
dory|Liten hjelpebåt som brukes under fiske og fangst
knusk|Tørket sopp som ble brukt til å få fyr på et bål
slupp|Lite seilfartøy med én mast
kont|Bæreveske laget av never eller bøyelige kvister
utrert|Overdrevet eller drevet til det ytterste
ambar|Trespann som gjerne har lokk og to håndtak
pekuniær|Som har med penger å gjøre
kams|Boller laget av mel og fiskelever
tylft|En mengde på tolv stykker
stomle|Gå ustøtt og famle seg fram
spygatt|Åpning i skipssiden som slipper vann ut fra dekket
interpolere|Skyte inn ord eller hele avsnitt i en eksisterende tekst
veft|Trådene som går på tvers i en vev
proklama|Kunngjøring som gir arvinger eller kreditorer en frist for å melde krav
taskenspiller|Person som lurer andre med knep og bedrag
sybaritt|Person som setter stor pris på luksus og livets nytelser
sinter|Avleiring som dannes når blant annet kalk felles ut av vann
meddrag|Renne hogd ut på undersiden av en stokk i en laftevegg
nivellere|Måle høydeforskjellen mellom punkter ved hjelp av instrumenter
nokke|Ytterste ende av en rå eller bom på en seilbåt
kaskett|Gammeldags skyggelue som gjerne hørte til en uniform
remonte|Ung hest som ennå ikke er trent opp til militærtjeneste
natthus|Stativ om bord på et skip med et opplyst kompass på toppen
parament|Tekstiler som brukes i en kirke
kibb|Kasse som henger i en taubane for å frakte last
feisel|Hammer som har en slagflate i hver ende av hodet
keip|Vinkelformet trestykke som holder en åre på plass på båtripa
bonett|Smalt ekstraseil som festes nederst på et større seil
possement|Pynt av snorer, bånd og dusker på blant annet møbler
esing|Kraftig list langs overkanten av en båtside
serk|Gammelt underplagg for kvinner som ligner en kjole
makadam|Veidekke av knust stein og fuktig sand
karniss|List som ser ut som en S i tverrsnitt
hamleband|Løkke av tau eller vidje som holder åra fast i keipen
simili|Etterligning som særlig brukes om uekte smykker
retorte|Glasskolbe med nedoverbøyd hals brukt ved destillasjon
bendsel|Surring med tynn line eller seilgarn om bord på en båt
dor|Spiss stålbolt som blant annet brukes til å drive ut nagler
filister|Selvgod person med trange synspunkter
doyen|Den med høyest ansiennitet blant diplomatene i et land
estrade|Opphøyd plattform for den som opptrer
apsis|Halvrundt tilbygg bak alteret i en kirke
flottenfeier|Person som lever på stor fot
avbikt|Innrømmelse av skyld med en bønn om tilgivelse
aphel|Punktet i en planets bane der den er lengst fra sola
lispund|Gammel vektenhet som etter hvert tilsvarte rundt åtte kilo
seksa|Kveldsmåltid under en festlig tilstelning utenfor det private hjem
`.trim().split(/\r?\n/).map(linje => linje.split('|'))
  const id = ord => ord.trim().normalize('NFC').toLowerCase()
  const bank = window.BLOFFORD ??= []
  const kjent = new Set(bank.map(([ord]) => id(ord)))
  for (const par of nye) {
    if (!kjent.has(id(par[0]))) bank.push(par)
    kjent.add(id(par[0]))
  }

  const nøkkel = 'bloff-ordboka.brukt.v1'
  let brukt = new Set()
  let sist
  try {
    const lagret = JSON.parse(window.localStorage.getItem(nøkkel))
    if (Array.isArray(lagret)) {
      brukt = new Set(lagret)
      sist = lagret[lagret.length - 1]
    }
  } catch { /* Uten lokal lagring huskes ordene til siden lukkes. */ }

  window.trekkBlofford = () => {
    const alle = window.BLOFFORD
    if (!alle.length) throw new Error('Ordlista er tom')
    let valg = alle.filter(([ord]) => !brukt.has(id(ord)))
    if (!valg.length) {
      brukt.clear()
      valg = alle.filter(([ord]) => id(ord) !== sist)
      if (!valg.length) valg = alle
    }
    const par = valg[Math.floor(Math.random() * valg.length)]
    sist = id(par[0])
    brukt.add(sist)
    try {
      window.localStorage.setItem(nøkkel, JSON.stringify([...brukt]))
    } catch { /* Fortsett med historikken i minnet. */ }
    return [...par]
  }
})()
