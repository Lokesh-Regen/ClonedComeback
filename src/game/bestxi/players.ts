/**
 * Best XI: every player who can be drawn, once. One row can belong to many teams.
 *
 * name | nation | positions, best first | rating at his peak | teams | six card stats | extras
 *
 * Teams: rma bar atm psg mun bay mci ars che liv int mil are clubs he played for,
 * LL PL BL L1 are the leagues he made his name in, and his nation is added by itself
 * ("-n" keeps out somebody who hardly played for it).
 * Stats: pace shooting passing dribbling defending physical; for goalkeepers diving handling
 * kicking reflexes speed positioning. Left empty when the Auction card already has them.
 * Extras: h strong in the air, k set pieces, e never stops running.
 */
export const ROWS = `
Lev Yashin|Russia|GK|94||93 91 78 95 60 93|
Gianluigi Buffon|Italy|GK|93|psg||
Manuel Neuer|Germany|GK|92|bay BL||
Iker Casillas|Spain|GK|91|rma LL||
Petr Čech|Czech Republic|GK|90|che ars PL||
Peter Schmeichel|Denmark|GK|92|mun mci PL||
Emiliano Martínez|Argentina|GK|87|ars che||
Hugo Lloris|France|GK|87|PL||
Thibaut Courtois|Belgium|GK|91|rma atm che LL||
Alisson|Brazil|GK|90|liv PL||
Marc-André ter Stegen|Germany|GK|88|bar LL||
Dino Zoff|Italy|GK|92||90 90 74 91 50 94|
Gordon Banks|England|GK|91||91 88 72 93 54 90|
Sepp Maier|Germany|GK|91|bay BL|90 87 74 93 56 89|
Oliver Kahn|Germany|GK|92|bay BL|91 88 76 93 52 92|
Edwin van der Sar|Netherlands|GK|90|mun PL|87 88 86 88 50 92|
Peter Shilton|England|GK|88||87 86 70 89 48 90|
David Seaman|England|GK|87|ars mci PL|85 86 74 87 48 88|
Jordan Pickford|England|GK|85||84 80 88 87 56 82|
Ray Clemence|England|GK|88|liv|87 86 74 88 54 88|
Bruce Grobbelaar|Zimbabwe|GK|84|liv|87 78 72 88 64 78|
Pepe Reina|Spain|GK|85|liv mil|83 83 87 85 50 85|
Jens Lehmann|Germany|GK|87|ars mil PL BL|85 84 78 88 54 85|
David Raya|Spain|GK|88|ars PL|86 86 89 87 54 87|
Pat Jennings|Northern Ireland|GK|87|ars|87 88 72 88 48 88|
Ederson|Brazil|GK|88|mci PL|85 82 94 87 64 85|
Joe Hart|England|GK|84|mci|84 80 72 87 54 82|
Bert Trautmann|Germany|GK|87|mci -n|88 85 74 89 54 87|
Édouard Mendy|Senegal|GK|85|che|85 81 76 87 54 85|
Peter Bonetti|England|GK|85|che|87 82 70 89 60 83|
David de Gea|Spain|GK|89|mun atm PL|88 82 76 93 55 86|
Gianluigi Donnarumma|Italy|GK|90|psg mil mci L1|91 85 78 91 53 87|
Bernard Lama|France|GK|86|psg L1|89 81 72 89 60 82|
Keylor Navas|Costa Rica|GK|88|rma psg|90 82 74 92 54 86|
Joël Bats|France|GK|86|psg L1|85 84 72 88 52 86|
Fabien Barthez|France|GK|87|mun L1|88 82 79 90 60 84|
Mike Maignan|France|GK|88|mil L1|87 84 88 89 56 86|
Grégory Coupet|France|GK|85|psg atm L1|84 84 76 87 50 85|
Steve Mandanda|France|GK|84|L1|84 80 72 87 54 83|
Jan Oblak|Slovenia|GK|91|atm LL|88 91 79 91 48 91|
Abel Resino|Spain|GK|83|atm|83 81 70 85 48 84|
Víctor Valdés|Spain|GK|87|bar mun LL|85 81 87 88 56 85|
Andoni Zubizarreta|Spain|GK|87|bar LL|84 87 74 86 46 89|
Joan García|Spain|GK|86|bar LL|88 82 82 90 54 82|
Ricardo Zamora|Spain|GK|89|bar rma|89 86 70 92 56 89|
Santiago Cañizares|Spain|GK|87|rma LL|86 84 75 89 54 86|
Unai Simón|Spain|GK|86|LL|85 83 84 87 52 85|
Luis Arconada|Spain|GK|86|LL|88 81 70 90 58 83|
Dida|Brazil|GK|88|mil|90 80 73 91 50 85|
Sebastiano Rossi|Italy|GK|85|mil -n|84 84 70 86 48 87|
Christian Abbiati|Italy|GK|83|mil atm|83 80 70 86 48 83|
Fabio Cudicini|Italy|GK|84|mil -n|84 83 68 86 50 86|
Júlio César|Brazil|GK|89|int|89 84 78 91 54 87|
Walter Zenga|Italy|GK|89|int|91 84 73 91 56 86|
Samir Handanović|Slovenia|GK|87|int|88 82 74 89 50 87|
Francesco Toldo|Italy|GK|87|int|88 83 72 89 50 86|
Yann Sommer|Switzerland|GK|87|int bay BL|87 83 84 89 52 86|
Gianluca Pagliuca|Italy|GK|87|int|88 83 72 89 54 86|
Gilmar|Brazil|GK|89||88 87 72 90 54 89|
Cláudio Taffarel|Brazil|GK|87||87 84 72 89 52 87|
Harald Schumacher|Germany|GK|88|bay BL|88 85 74 89 60 87|
Ubaldo Fillol|Argentina|GK|89|atm|91 85 72 92 57 87|
Sergio Goycochea|Argentina|GK|84||86 80 70 88 54 80|
Sergio Romero|Argentina|GK|83|mun|83 80 72 86 50 82|
Rui Patrício|Portugal|GK|86||85 83 76 87 50 86|
Vítor Baía|Portugal|GK|88|bar|87 86 80 88 56 87|
Diogo Costa|Portugal|GK|87||86 83 89 88 55 85|
Manuel Bento|Portugal|GK|86||88 82 70 89 58 84|
Hans van Breukelen|Netherlands|GK|87||86 85 74 88 52 87|
Jasper Cillessen|Netherlands|GK|83|bar|82 80 83 85 50 82|
Bart Verbruggen|Netherlands|GK|84||84 80 86 86 52 82|
Paolo Maldini|Italy|LB/CB|94|mil||h
Roberto Carlos|Brazil|LB|92|rma int LL||ke
Ashley Cole|England|LB|89|ars che PL||e
Marcelo|Brazil|LB|89|rma LL||
Andrew Robertson|Scotland|LB|88|liv PL||e
Luke Shaw|England|LB|84|mun||
Jordi Alba|Spain|LB|88|bar LL||e
Patrice Evra|France|LB|87|mun L1 PL||e
Ferland Mendy|France|LB|84|rma||
Nacho Monreal|Spain|LB|82|ars||
Giacinto Facchetti|Italy|LB|93|int|89 80 79 82 92 88|he
Nílton Santos|Brazil|LB|92||86 66 85 86 92 82|
Paul Breitner|Germany|LB/CM|91|bay rma BL|82 85 86 83 86 86|ke
Andreas Brehme|Germany|LB|90|bay int BL|83 82 88 81 86 82|k
Philipp Lahm|Germany|RB/LB/CDM|91|bay BL|84 60 87 86 91 72|e
Bixente Lizarazu|France|LB|89|bay BL L1|88 62 80 84 88 82|e
David Alaba|Austria|LB/CB|88|bay rma BL LL|85 71 84 82 86 79|k
Alphonso Davies|Canada|LB|87|bay BL|96 68 78 86 78 77|
Karl-Heinz Schnellinger|Germany|LB/CB|89|mil BL|83 58 77 77 91 87|h
Hans-Peter Briegel|Germany|LB/CDM|87|BL|86 73 74 74 88 94|he
Dedê|Brazil|LB|84|BL -n|86 66 80 82 81 78|e
Raphaël Guerreiro|Portugal|LB/CM|86|bay BL|78 76 87 86 76 66|k
Alejandro Grimaldo|Spain|LB|87|BL|82 78 89 84 78 66|k
Denis Irwin|Ireland|LB/RB|87|mun PL|78 70 83 78 87 76|k
Stuart Pearce|England|LB|87|mci PL|79 77 76 72 88 90|k
Leighton Baines|England|LB|84|PL|78 74 87 78 80 72|k
Ray Wilson|England|LB|88||84 52 80 80 90 80|
Nigel Winterburn|England|LB|85|ars PL|77 60 77 74 86 80|e
Kenny Sansom|England|LB|87|ars|84 58 83 82 87 75|
Gaël Clichy|France|LB|83|ars mci|88 50 75 79 81 74|e
Oleksandr Zinchenko|Ukraine|LB/CM|82|mci ars|74 71 85 83 76 69|
Riccardo Calafiori|Italy|LB/CB|84|ars|80 68 79 79 83 83|h
Marc Cucurella|Spain|LB|86|rma che|78 63 79 80 85 78|e
Marcos Alonso|Spain|LB|82|che bar -n|68 82 82 74 77 82|k
Graeme Le Saux|England|LB|84|che PL|84 66 81 78 82 77|
Ben Chilwell|England|LB|83|che|80 70 81 79 79 76|
Alan Kennedy|England|LB|84|liv -n|82 70 76 75 83 82|e
Emlyn Hughes|England|CB/LB|87|liv|82 68 78 76 88 85|e
John Arne Riise|Norway|LB|84|liv|82 82 77 73 80 86|ke
Milos Kerkez|Hungary|LB|82|liv|89 61 76 78 78 78|e
Aleksandar Kolarov|Serbia|LB|84|mci int|75 81 82 74 79 85|k
Joško Gvardiol|Croatia|CB/LB|88|mci PL BL|82 71 80 81 87 86|h
Filipe Luís|Brazil|LB|87|atm che LL|82 64 80 82 88 80|
Lucas Hernández|France|LB/CB|86|atm bay psg|81 60 74 73 87 84|
Joan Capdevila|Spain|LB|84|atm|79 70 79 76 83 80|
Maxwell|Brazil|LB|84|int bar psg|80 60 81 83 80 73|
Nuno Mendes|Portugal|LB|90|psg L1|94 74 81 87 85 81|e
Layvin Kurzawa|France|LB|81|psg|85 73 76 78 76 76|
Gabriel Heinze|Argentina|LB/CB|85|psg mun rma|78 65 72 70 87 88|h
José Antonio Camacho|Spain|LB|87|rma LL|84 62 76 76 88 87|e
Éric Abidal|France|LB/CB|87|bar L1|85 48 74 74 88 84|
Alejandro Balde|Spain|LB|84|bar|91 58 77 85 78 72|
Sergi Barjuán|Spain|LB|85|bar atm|86 62 79 82 83 74|e
Giovanni van Bronckhorst|Netherlands|LB|85|bar ars|79 79 83 79 82 80|k
Theo Hernández|France|LB|88|mil rma|95 78 79 84 81 86|e
Serginho|Brazil|LB/LW|85|mil|94 74 83 85 74 74|k
Federico Dimarco|Italy|LB|88|int|83 84 90 82 80 72|k
Cristian Chivu|Romania|LB/CB|85|int|72 66 80 74 87 82|k
Júnior|Brazil|LB/CM|90||84 76 89 88 85 78|e
Branco|Brazil|LB|86||82 85 82 80 81 84|k
Juan Pablo Sorín|Argentina|LB|86|psg bar|82 74 78 80 83 82|he
Nicolás Tagliafico|Argentina|LB|84||79 62 76 77 84 81|e
Alberto Tarantini|Argentina|LB|85||82 58 74 74 86 85|
Silvio Marzolini|Argentina|LB|88||83 62 81 81 88 81|
Fábio Coentrão|Portugal|LB|84|rma|85 70 79 82 81 77|e
Rafael Gordillo|Spain|LB/LW|88|rma LL|86 74 82 84 82 80|e
Ruud Krol|Netherlands|LB/CB|91||82 74 86 80 91 84|
Daley Blind|Netherlands|LB/CB|83|mun bay|58 67 84 77 82 72|
Arthur Numan|Netherlands|LB|85||82 66 80 78 85 80|
Nathan Aké|Netherlands|CB/LB|84|mci che|76 56 75 76 85 80|h
Micky van de Ven|Netherlands|CB/LB|85|PL|93 52 69 74 85 83|
Manuel Amoros|France|LB/RB|88|L1|86 64 80 81 88 80|e
Maxime Bossis|France|CB/LB|88|L1|80 58 77 74 90 83|
Antonio Cabrini|Italy|LB|91||86 77 82 82 88 83|e
Fabio Grosso|Italy|LB|85|int|80 74 80 78 82 79|k
Gianluca Zambrotta|Italy|LB/RB|89|bar mil|88 66 80 83 87 82|e
Franco Baresi|Italy|CB|94|mil||
Leonardo Bonucci|Italy|CB|88|mil int||h
Fabio Cannavaro|Italy|CB|92|rma int||h
Virgil van Dijk|Netherlands|CB|92|liv PL||h
John Terry|England|CB|90|che PL||h
Harry Maguire|England|CB|83|mun||h
Joël Matip|Cameroon|CB|84|liv||h
Matthijs de Ligt|Netherlands|CB|86|bay mun||h
Sergio Ramos|Spain|CB/RB|92|rma psg LL||h
Franz Beckenbauer|Germany|CB/CDM|95|bay BL||
Alessandro Nesta|Italy|CB|93|mil||h
Rio Ferdinand|England|CB|90|mun PL||h
Gerard Piqué|Spain|CB|89|bar mun LL||h
Raphaël Varane|France|CB|88|rma mun LL||h
Gary Cahill|England|CB|84|che||h
Antonio Rüdiger|Germany|CB|88|rma che LL||h
Thiago Silva|Brazil|CB|90|psg mil che L1||h
John Stones|England|CB|86|int mci||
Fernando Hierro|Spain|CB/CDM|91|rma LL|72 81 85 77 90 87|hk
Manolo Sanchís|Spain|CB|87|rma LL|76 50 77 74 89 81|
Pepe|Portugal|CB|89|rma LL|80 52 66 66 90 90|h
José Santamaría|Uruguay|CB|89|rma|78 48 72 70 91 90|h
Éder Militão|Brazil|CB|86|rma|85 54 70 72 86 84|h
Goyo Benito|Spain|CB|85|rma|74 42 64 62 88 88|h
Carles Puyol|Spain|CB/RB|91|bar LL|78 50 68 66 93 90|he
Ronald Koeman|Netherlands|CB|91|bar LL|66 90 91 77 86 84|k
Rafael Márquez|Mexico|CB/CDM|87|bar L1 LL|72 68 85 77 87 80|hk
Laurent Blanc|France|CB|89|bar int mun L1|68 73 84 78 90 83|h
Ronald Araújo|Uruguay|CB/RB|86|liv bar|82 54 66 68 86 88|h
Pau Cubarsí|Spain|CB|87|bar LL|74 46 85 78 87 78|
Migueli|Spain|CB|87|bar|80 46 64 62 89 92|h
Samuel Umtiti|France|CB|85|bar|72 60 73 72 86 82|h
Frank de Boer|Netherlands|CB|89|bar|68 74 88 77 88 82|k
Javier Mascherano|Argentina|CDM/CB|88|bar liv LL|74 52 78 74 90 82|e
Diego Godín|Uruguay|CB|90|atm int LL|66 54 66 62 92 87|h
José María Giménez|Uruguay|CB|86|atm|76 52 65 62 87 87|h
Miranda|Brazil|CB|88|atm int LL|74 42 66 64 90 82|h
Luís Pereira|Brazil|CB|88|atm|78 58 75 76 89 86|h
Jorge Griffa|Argentina|CB|86|atm -n|74 48 66 64 88 88|h
Stefan Savić|Montenegro|CB|84|atm mci|68 40 64 62 86 83|h
Robin Le Normand|Spain|CB|84|atm|70 42 68 64 85 84|h
Marquinhos|Brazil|CB|90|psg L1|79 54 79 76 90 81|h
Ricardo Gomes|Brazil|CB|87|psg L1|70 62 77 72 89 85|h
Alain Roche|France|CB|85|psg L1|74 52 72 68 87 83|h
Willian Pacho|Ecuador|CB|88|psg L1|82 44 73 73 89 87|h
David Luiz|Brazil|CB|86|che psg ars|74 72 80 75 84 83|hk
Mamadou Sakho|France|CB|83|psg liv|68 46 68 62 84 86|h
Presnel Kimpembe|France|CB|84|psg|77 40 68 68 85 83|h
Nemanja Vidić|Serbia|CB|90|mun int PL|64 55 60 56 92 91|h
Jaap Stam|Netherlands|CB|90|mun mil PL|72 45 65 60 92 94|h
Gary Pallister|England|CB|86|mun PL|72 48 68 64 87 86|h
Steve Bruce|England|CB|86|mun PL -n|56 62 64 58 88 89|h
Paul McGrath|Ireland|CB|88|mun PL|70 56 72 68 90 88|h
Lisandro Martínez|Argentina|CB|85|mun|70 54 78 74 86 82|
Duncan Edwards|England|CDM/CB|91|mun|80 82 84 82 89 95|he
Bill Foulkes|England|CB|84|mun|68 42 62 58 87 88|h
Hans-Georg Schwarzenbeck|Germany|CB|87|bay BL|72 52 64 60 90 90|h
Klaus Augenthaler|Germany|CB|88|bay BL|68 76 80 71 88 86|hk
Jürgen Kohler|Germany|CB|90|bay BL|74 44 62 60 93 88|h
Lúcio|Brazil|CB|90|bay int BL|80 66 70 74 89 90|h
Jérôme Boateng|Germany|CB|88|bay mci BL|79 53 78 70 88 87|h
Mats Hummels|Germany|CB|90|bay BL|63 60 82 75 91 82|h
Samuel Kuffour|Ghana|CB|85|bay BL|82 42 60 64 86 88|h
Dayot Upamecano|France|CB|88|bay BL|83 46 74 74 87 86|h
Kim Min-jae|South Korea|CB|85|bay|80 40 72 68 86 86|h
Matthias Sammer|Germany|CB/CDM|92|int BL|80 78 86 82 90 84|e
Karlheinz Förster|Germany|CB|89|BL L1|75 46 70 68 92 85|h
Per Mertesacker|Germany|CB|84|ars|38 46 72 58 87 80|h
Jonathan Tah|Germany|CB|88|bay BL|78 48 78 68 88 88|h
Naldo|Brazil|CB|85|BL|66 72 66 62 86 87|hk
Vincent Kompany|Belgium|CB|90|mci PL|70 54 70 68 91 90|h
Rúben Dias|Portugal|CB|90|mci PL|68 42 72 68 91 88|h
Aymeric Laporte|Spain|CB|87|mci|65 52 80 70 88 80|h
Nicolás Otamendi|Argentina|CB|86|mci|64 56 70 64 87 83|h
Manuel Akanji|Switzerland|CB|86|mci int BL|78 48 78 74 86 82|
Joleon Lescott|England|CB|83|mci|74 52 60 60 84 84|h
Marc Guéhi|England|CB|86|mci PL|76 46 77 72 86 80|
Tony Adams|England|CB|89|ars PL|62 52 70 62 91 90|h
Sol Campbell|England|CB|89|ars PL|78 50 64 62 90 93|h
William Saliba|France|CB|90|ars PL|83 42 77 77 90 86|h
Gabriel Magalhães|Brazil|CB|89|ars PL|74 60 72 66 90 88|h
Martin Keown|England|CB|86|ars|78 44 60 60 88 86|h
Laurent Koscielny|France|CB|86|ars|78 44 70 68 87 78|h
Kolo Touré|Ivory Coast|CB|86|ars mci liv|82 54 68 68 87 85|e
David O'Leary|Ireland|CB|86|ars|72 44 72 66 88 82|h
Thomas Vermaelen|Belgium|CB|84|ars bar|72 66 74 68 84 80|h
William Gallas|France|CB/RB|87|che ars PL|80 56 68 70 88 84|h
Ricardo Carvalho|Portugal|CB|90|che rma PL|76 48 72 73 91 78|
Marcel Desailly|France|CB/CDM|91|mil che PL L1|76 56 72 70 92 93|h
Frank Leboeuf|France|CB|85|che|62 72 80 70 85 78|k
Ron Harris|England|CB|84|che -n|70 42 62 58 87 90|
Alan Hansen|Scotland|CB|90|liv|72 50 84 80 91 82|h
Jamie Carragher|England|CB/RB|87|liv PL|66 42 66 60 90 82|h
Sami Hyypiä|Finland|CB|88|liv PL|46 56 72 60 90 87|h
Mark Lawrenson|Ireland|CB|88|liv|83 56 77 74 89 80|
Phil Thompson|England|CB|86|liv|70 46 74 68 88 78|h
Ibrahima Konaté|France|CB|87|rma liv PL|80 42 68 68 88 89|h
Ron Yeats|Scotland|CB|86|liv|64 44 62 56 89 92|h
Daniel Agger|Denmark|CB|84|liv|70 66 76 72 84 80|h
Walter Samuel|Argentina|CB|89|rma int|66 48 62 58 92 90|h
Marco Materazzi|Italy|CB|86|int|62 66 66 58 87 89|hk
Iván Córdoba|Colombia|CB|86|int|86 46 62 68 87 84|h
Armando Picchi|Italy|CB|88|int|72 42 76 68 91 82|
Alessandro Bastoni|Italy|CB|89|int|76 48 84 78 88 83|h
Milan Škriniar|Slovakia|CB|86|int psg|76 48 68 66 87 84|h
Stefan de Vrij|Netherlands|CB|86|int|66 42 74 68 88 80|h
Riccardo Ferri|Italy|CB|86|int|76 42 64 60 89 84|h
Daniel Passarella|Argentina|CB|93|int|78 84 81 75 91 88|hk
Alessandro Costacurta|Italy|CB|88|mil|74 42 73 70 90 80|
Cesare Maldini|Italy|CB|88|mil|74 48 78 74 89 82|h
Fikayo Tomori|England|CB|84|mil che|85 44 66 68 84 82|
Aldair|Brazil|CB|89||76 58 79 76 89 82|h
Hilderaldo Bellini|Brazil|CB|88||72 44 66 62 90 91|h
Juan|Brazil|CB|87|BL|74 56 74 72 88 80|h
Oscar Ruggeri|Argentina|CB|88|rma|74 58 66 64 89 90|h
Roberto Ayala|Argentina|CB|89|mil LL|74 54 68 66 91 83|h
Cristian Romero|Argentina|CB|88|atm PL|78 48 70 68 89 87|h
Roberto Perfumo|Argentina|CB|88||74 52 76 74 90 82|
Martín Demichelis|Argentina|CB|84|bay mci|60 60 75 68 84 80|h
Fernando Couto|Portugal|CB|87|bar|72 60 68 64 88 90|h
Bruno Alves|Portugal|CB|85||70 68 66 58 86 91|hk
Germano|Portugal|CB|88||74 46 72 70 90 87|h
Humberto Coelho|Portugal|CB|89|psg|76 70 77 74 89 86|h
Jorge Costa|Portugal|CB|86||66 48 64 58 88 88|h
Gonçalo Inácio|Portugal|CB|84||76 50 78 72 84 78|h
Barry Hulshoff|Netherlands|CB|85||72 60 72 66 87 88|h
Arie Haan|Netherlands|CB/CM|87||76 84 83 79 84 80|k
John Heitinga|Netherlands|CB|82|atm|72 56 68 66 82 80|
Marius Trésor|France|CB|89|L1|82 58 76 76 90 90|h
Lilian Thuram|France|RB/CB|91|bar L1|86 54 72 74 92 89|h
Basile Boli|France|CB|86|L1|78 56 62 62 87 92|h
Cris|Brazil|CB|84|L1 -n|68 60 62 58 86 88|h
Bobby Moore|England|CB|93||72 54 85 76 94 82|
Jack Charlton|England|CB|88||62 58 66 56 90 91|h
Terry Butcher|England|CB|87||58 48 66 56 89 92|h
Des Walker|England|CB|87|PL|94 34 60 64 89 80|
Ledley King|England|CB|86|PL|78 48 70 68 88 83|h
Jan Vertonghen|Belgium|CB/LB|87|PL|70 64 78 74 87 82|h
Toby Alderweireld|Belgium|CB|86|PL atm|62 58 82 68 88 80|h
Gaetano Scirea|Italy|CB|93||76 62 86 82 93 78|
Giorgio Chiellini|Italy|CB|90||68 46 60 58 93 89|h
Andrea Barzagli|Italy|CB|87|BL|74 38 64 60 90 84|h
Roberto Rosato|Italy|CB|86|mil|78 44 66 66 89 84|h
Cafu|Brazil|RB|92|mil||e
Dani Alves|Brazil|RB|90|bar psg LL||ke
Javier Zanetti|Argentina|RB/CM|91|int||e
Trent Alexander-Arnold|England|RB|88|liv rma PL||k
Kyle Walker|England|RB|87|mci mil PL||
Gary Neville|England|RB|87|mun PL||e
César Azpilicueta|Spain|RB/CB|86|che atm PL||e
João Cancelo|Portugal|RB/LB|87|mci bay bar int||
Reece James|England|RB|86|che||k
Kieran Trippier|England|RB|85|atm||k
Carlos Alberto|Brazil|RB|93||86 78 85 84 88 85|k
Djalma Santos|Brazil|RB|92||85 62 82 80 91 88|e
Maicon|Brazil|RB|90|int mci|87 80 81 82 84 90|e
Jorginho|Brazil|RB|87|bay BL|84 66 85 82 84 78|e
Dani Carvajal|Spain|RB|89|rma LL|82 60 81 81 87 81|e
Míchel Salgado|Spain|RB|87|rma LL|83 56 77 77 87 86|e
Chendo|Spain|RB|84|rma|82 46 70 70 86 82|
Albert Ferrer|Spain|RB|85|bar che|84 48 75 76 86 78|e
Jules Koundé|France|RB/CB|89|bar LL|85 54 80 79 89 79|e
Juanfran|Spain|RB|84|atm rma|82 60 77 77 83 73|e
Marcos Llorente|Spain|RB/CM|86|atm rma LL|89 77 80 80 80 82|e
Nahuel Molina|Argentina|RB|83|atm|84 72 77 77 78 74|e
Tomás Reñones|Spain|RB|84|atm|76 48 72 70 86 86|
Achraf Hakimi|Morocco|RB|91|psg int rma L1 BL|95 82 84 86 81 81|ke
Serge Aurier|Ivory Coast|RB|82|psg|82 66 77 78 78 82|
Thomas Meunier|Belgium|RB|83|psg|78 72 77 76 80 84|h
Paul Parker|England|RB|83|mun|84 42 68 72 86 76|
Diogo Dalot|Portugal|RB/LB|84|mun mil|83 68 79 80 80 79|
Willy Sagnol|France|RB|87|bay BL L1|78 62 85 76 87 81|
Benjamin Pavard|France|RB/CB|86|bay int|76 70 77 74 86 80|h
Joshua Kimmich|Germany|CDM/RB|90|bay BL|70 74 91 84 83 78|ke
Manfred Kaltz|Germany|RB|89|BL|80 77 89 80 85 82|k
Berti Vogts|Germany|RB|90|BL|84 46 72 74 93 84|e
Łukasz Piszczek|Poland|RB|85|BL|81 66 77 76 84 80|e
Jeremie Frimpong|Netherlands|RB/RW|85|liv BL|95 74 77 87 73 68|e
Konrad Laimer|Austria|RB/CM|84|bay|83 64 76 77 82 79|e
Pablo Zabaleta|Argentina|RB|87|mci PL|76 60 77 77 87 84|e
Bacary Sagna|France|RB|86|ars mci PL|82 46 76 75 86 81|he
Micah Richards|England|RB|82|mci|86 56 64 68 81 89|h
Lee Dixon|England|RB|86|ars PL|76 58 78 73 87 79|e
Lauren|Cameroon|RB|86|ars PL|80 58 75 76 86 86|
Ben White|England|RB/CB|85|ars|76 54 80 77 85 76|
Jurriën Timber|Netherlands|RB/CB|88|ars PL|82 60 79 82 87 82|
Héctor Bellerín|Spain|RB|82|ars bar|91 56 75 79 77 67|
Branislav Ivanović|Serbia|RB/CB|87|che PL|74 66 72 66 88 90|h
Paulo Ferreira|Portugal|RB|85|che|78 50 76 73 87 77|
Dan Petrescu|Romania|RB|84|che|80 74 80 78 80 73|
Phil Neal|England|RB|89|liv|80 73 84 77 88 80|k
Steve Nicol|Scotland|RB|87|liv|80 73 80 77 86 82|e
Steve Finnan|Ireland|RB|84|liv|78 54 80 74 84 76|
Glen Johnson|England|RB|83|liv che|80 69 77 80 78 77|
Giuseppe Bergomi|Italy|CB/RB|91|int|80 58 74 73 92 86|h
Tarcisio Burgnich|Italy|RB/CB|90|int|80 46 70 68 93 89|h
Denzel Dumfries|Netherlands|RB|87|rma int|85 77 76 77 81 88|he
Mauro Tassotti|Italy|RB|88|mil|79 54 80 76 89 82|
Christian Panucci|Italy|RB|87|mil rma int che|79 64 74 73 87 84|h
Ignazio Abate|Italy|RB|82|mil|90 46 73 75 79 75|e
Massimo Oddo|Italy|RB|83|mil bay|76 68 83 75 79 74|k
Hugo Ibarra|Argentina|RB|84|L1|83 54 74 78 83 77|e
Nicolás Burdisso|Argentina|RB/CB|83|int|68 48 66 62 85 83|h
João Domingos Pinto|Portugal|RB|88||80 58 80 78 88 81|e
José Bosingwa|Portugal|RB|83|che|89 60 75 79 79 77|
Miguel Monteiro|Portugal|RB|84|LL|86 60 74 79 81 80|e
Wim Suurbier|Netherlands|RB|88|L1|87 62 78 78 87 84|e
Michael Reiziger|Netherlands|RB|84|mil bar|84 42 72 74 84 78|
Gregory van der Wiel|Netherlands|RB|82|psg|82 60 74 76 78 76|
Mathieu Debuchy|France|RB|82|ars L1|78 62 76 75 81 78|
Jocelyn Angloma|France|RB|85|psg int L1|86 64 74 77 83 82|e
George Cohen|England|RB|88||88 52 76 78 88 83|e
Claudio Gentile|Italy|RB/CB|91||80 46 68 66 94 89|
Giovanni Di Lorenzo|Italy|RB|86||79 68 81 78 84 81|he
Alessandro Florenzi|Italy|RB|82|psg mil|80 74 80 78 76 69|e
Claude Makélélé|France|CDM|90|rma che psg L1 PL||e
Sergio Busquets|Spain|CDM|91|bar LL||
N'Golo Kanté|France|CDM/CM|90|che PL||e
Casemiro|Brazil|CDM|89|rma mun LL||h
Roy Keane|Ireland|CDM/CM|91|mun PL||e
Fabinho|Brazil|CDM|87|liv L1||h
Rodri|Spain|CDM|92|bar mci atm PL||h
Declan Rice|England|CDM/CM|90|ars PL||ke
Javi Martínez|Spain|CDM/CB|87|bay BL||h
Fernando Redondo|Argentina|CDM|91|rma mil LL|73 70 90 91 86 82|
Aurélien Tchouaméni|France|CDM/CB|87|rma L1|75 74 82 79 86 86|h
Xabi Alonso|Spain|CDM/CM|90|rma liv bay LL|58 80 94 81 82 78|k
Uli Stielike|Germany|CDM/CB|88|rma BL|76 74 82 78 88 85|
Pep Guardiola|Spain|CDM|89|bar LL|62 66 93 84 80 66|
Yaya Touré|Ivory Coast|CM/CDM|90|mci bar PL|78 86 84 84 80 93|ke
Edgar Davids|Netherlands|CDM/CM|90|mil bar int|82 74 82 87 86 88|e
Gabi|Spain|CDM/CM|85|atm|66 68 82 77 83 78|e
Diego Simeone|Argentina|CDM/CM|88|atm int LL|74 78 79 77 87 88|he
Thomas Partey|Ghana|CDM/CM|84|atm ars|68 74 79 79 83 82|
Koke|Spain|CM/CDM|87|atm LL|65 74 88 82 78 76|ke
Thiago Motta|Italy|CDM/CM|86|bar atm int psg|52 72 86 79 83 78|h
Vitinha|Portugal|CM/CDM|91|psg L1|76 79 91 92 72 68|e
Luis Fernández|France|CDM|88|psg L1|80 72 80 80 87 84|e
Vincent Guérin|France|CDM/CM|84|psg|77 72 78 78 82 80|e
Michael Carrick|England|CDM/CM|87|mun PL|60 70 89 78 83 74|
Paul Ince|England|CDM/CM|87|mun int liv PL|78 74 78 78 85 88|e
Stefan Effenberg|Germany|CM/CDM|89|bay BL|68 85 90 81 78 87|k
Jens Jeremies|Germany|CDM|84|bay BL|78 62 70 68 85 87|e
Mark van Bommel|Netherlands|CDM/CM|87|bay bar mil BL|64 82 81 75 84 86|k
Fernandinho|Brazil|CDM|88|mci PL|74 74 81 80 86 81|e
Nigel de Jong|Netherlands|CDM|84|mci mil|70 50 74 70 86 84|e
Patrick Vieira|France|CDM/CM|92|ars mci int mil PL|80 76 84 84 89 93|he
Gilberto Silva|Brazil|CDM|87|ars PL|70 66 77 73 88 84|h
Emmanuel Petit|France|CDM/CM|88|ars bar che PL|74 80 85 79 85 84|k
Granit Xhaka|Switzerland|CDM/CM|86|ars BL||k
Nemanja Matić|Serbia|CDM|86|che mun PL|56 68 81 77 86 87|h
John Obi Mikel|Nigeria|CDM|84|che|62 56 79 76 83 82|
Michael Essien|Ghana|CDM/CM|88|che rma mil L1 PL|82 80 78 79 86 91|e
Moisés Caicedo|Ecuador|CDM|88|che PL|75 66 80 79 88 84|e
Didier Deschamps|France|CDM|88|che L1|72 60 80 75 88 80|e
Jorginho|Italy|CDM/CM|86|che ars||k
Graeme Souness|Scotland|CM/CDM|91|liv|74 84 89 82 86 90|k
Dietmar Hamann|Germany|CDM|85|liv bay mci|62 74 81 73 85 82|k
Ryan Gravenberch|Netherlands|CDM/CM|88|liv bay PL|79 74 84 87 83 82|
Esteban Cambiasso|Argentina|CDM/CM|89|int rma|70 78 83 80 87 82|he
Marcelo Brozović|Croatia|CDM/CM|87|int|68 76 86 83 79 74|e
Hakan Çalhanoğlu|Turkey|CDM/CM|88|int mil BL|68 87 90 83 75 74|k
Frank Rijkaard|Netherlands|CDM/CB|93|mil|78 78 84 83 90 89|h
Gennaro Gattuso|Italy|CDM|88|mil|78 60 70 69 88 91|e
Andrea Pirlo|Italy|CM/CDM|92|mil int|60 80 96 87 68 64|k
Demetrio Albertini|Italy|CM/CDM|88|mil atm bar|68 79 90 80 78 74|k
Massimo Ambrosini|Italy|CDM/CM|84|mil|66 74 76 72 83 84|h
Ismaël Bennacer|Algeria|CDM/CM|83|mil|78 68 80 84 79 71|e
Dunga|Brazil|CDM|88|BL|66 74 83 76 87 86|e
Falcão|Brazil|CM/CDM|91||78 83 90 88 81 80|
Clodoaldo|Brazil|CDM|88||78 70 84 84 85 80|e
Zito|Brazil|CDM|87||74 72 84 80 85 80|e
Bruno Guimarães|Brazil|CM/CDM|87|ars PL L1|69 76 86 86 80 83|e
Sami Khedira|Germany|CM/CDM|85|rma BL|74 76 78 78 82 84|he
Rainer Bonhof|Germany|CDM/CM|88|BL|80 88 82 77 82 88|ke
Guido Buchwald|Germany|CDM/CB|86|BL|76 60 72 72 87 88|h
Leandro Paredes|Argentina|CDM|84|psg|60 74 86 81 77 77|k
Enzo Fernández|Argentina|CM/CDM|87|mci che PL|70 79 87 82 80 79|k
Martín Zubimendi|Spain|CDM|87|ars LL|68 70 84 81 85 78|
Mauro Silva|Brazil|CDM|87|LL|70 48 78 76 90 88|e
Marcos Senna|Spain|CDM/CM|87|LL|72 83 84 78 85 83|k
David Albelda|Spain|CDM|85|LL|70 60 76 72 87 83|e
William Carvalho|Portugal|CDM|84||58 68 82 79 82 84|
Costinha|Portugal|CDM|85|atm L1|64 64 74 70 86 84|h
Paulo Sousa|Portugal|CDM/CM|86|int BL|68 66 87 82 82 76|
João Palhinha|Portugal|CDM|84|bay|62 66 72 70 87 87|h
Wim Jansen|Netherlands|CDM/CM|87||78 68 82 80 87 82|e
Jean Tigana|France|CM/CDM|90|L1|84 72 85 88 82 78|e
Eduardo Camavinga|France|CM/CDM|85|rma|80 68 82 85 82 79|
Nobby Stiles|England|CDM|86|mun|76 56 74 71 89 86|e
Owen Hargreaves|England|CDM/RB|84|bay mun mci|82 66 80 76 82 76|ke
Marco Tardelli|Italy|CM/CDM|90|int|84 80 82 82 86 85|e
Daniele De Rossi|Italy|CDM/CM|88||66 80 84 77 86 87|hk
Jérôme Rothen|France|LW|83|psg L1|78 74 85 82 52 66|k
Nicky Butt|England|CDM/CM|83|mun|74 68 74 71 82 83|e
Zinedine Zidane|France|CAM/CM|95|rma LL L1||
Xavi|Spain|CM|94|bar LL||
Luka Modrić|Croatia|CM|92|rma mil LL||e
Paul Scholes|England|CM|90|mun PL||
Arturo Vidal|Chile|CM/CDM|87|bay bar int BL||he
Jordan Henderson|England|CM/CDM|85|che liv PL||e
Andrés Iniesta|Spain|CM/LW|93|bar LL||
İlkay Gündoğan|Germany|CM|87|mci bar BL PL||
Johan Cruyff|Netherlands|ST/CAM/LW|96|bar LL||
Toni Kroos|Germany|CM|92|rma bay LL||k
Kevin De Bruyne|Belgium|CM/CAM|92|mci che PL BL||k
Frank Lampard|England|CM|91|che mci PL||ke
Steven Gerrard|England|CM|92|liv PL||ke
James Milner|England|CM/RB|83|mci liv PL||ke
Ivan Rakitić|Croatia|CM|87|bar LL BL||k
Bastian Schweinsteiger|Germany|CM/CDM|89|bay mun BL||
Leon Goretzka|Germany|CM|86|bay BL||h
Jude Bellingham|England|CAM/CM|91|rma BL LL|80 87 84 89 78 84|h
Guti|Spain|CM/CAM|85|rma|70 78 91 86 58 64|
Federico Valverde|Uruguay|CM/RW/RB|89|rma LL|90 84 85 84 82 83|e
Mesut Özil|Germany|CAM|90|rma ars BL PL|72 76 93 89 28 58|k
Kaká|Brazil|CAM|93|mil rma|91 88 88 93 38 74|
Pirri|Spain|CM/CB|89|rma LL|76 83 84 80 86 86|he
Alfredo Di Stéfano|Argentina|ST/CAM|95|rma LL|88 93 90 92 64 84|e
Clarence Seedorf|Netherlands|CM/CAM|90|rma int mil LL|76 86 88 88 74 87|
Bernd Schuster|Germany|CM/CAM|91|bar rma atm LL|72 87 94 87 70 78|k
James Rodríguez|Colombia|CAM/RW|87|rma bay L1|72 86 90 86 42 64|k
Michael Laudrup|Denmark|CAM/ST|92|bar rma LL|82 84 95 94 38 68|
Luís Figo|Portugal|RW/LW|92|rma bar int LL|87 84 90 93 44 77|k
Deco|Portugal|CM/CAM|90|bar che|72 82 91 89 74 72|k
Pedri|Spain|CM/CAM|91|bar LL|78 76 90 92 74 66|e
Frenkie de Jong|Netherlands|CM/CDM|89|bar LL|80 70 88 89 79 77|
Cesc Fàbregas|Spain|CM/CAM|89|ars bar che PL|66 80 93 84 64 64|k
Luis Suárez Miramontes|Spain|CM/CAM|92|bar int LL|76 87 93 90 66 73|k
Gavi|Spain|CM|84|bar|76 68 80 82 76 77|e
Dani Olmo|Spain|CAM/LW|87|bar BL|78 83 85 88 48 62|
László Kubala|Spain|ST/CAM|91|bar LL|82 92 88 92 42 86|k
Diego Maradona|Argentina|CAM/ST|97|bar||k
Saúl Ñíguez|Spain|CM|84|atm che|72 76 78 78 78 80|h
José Luis Caminero|Spain|CM/CAM|86|atm|76 80 82 83 72 78|
Arda Turan|Turkey|LW/CAM|86|atm bar|76 77 84 89 54 72|
Rodrigo De Paul|Argentina|CM|86|atm|76 78 84 83 76 80|e
Luis Aragonés|Spain|CAM/ST|88|atm|72 89 86 84 48 76|k
Adelardo Rodríguez|Spain|CM|87|atm|78 81 82 81 78 82|e
Milinko Pantić|Serbia|CAM|85|atm|66 84 89 82 50 66|k
Pablo Barrios|Spain|CM|84|atm|80 70 81 83 79 76|e
Blaise Matuidi|France|CM/CDM|86|psg L1|77 70 77 76 85 84|e
João Neves|Portugal|CM/CDM|90|psg L1|80 77 85 87 84 76|he
Fabián Ruiz|Spain|CM|88|psg L1|68 82 87 86 74 80|
Javier Pastore|Argentina|CAM/CM|86|psg L1|72 77 88 90 48 62|
Safet Sušić|Bosnia and Herzegovina|CAM/RW|90|psg L1|80 85 92 93 40 66|k
Raí|Brazil|CAM|88|psg L1|70 86 86 85 58 83|hk
Jay-Jay Okocha|Nigeria|CAM|88|psg L1 PL|82 82 84 95 40 74|k
Adrien Rabiot|France|CM/CDM|86|psg mil L1|74 74 81 81 79 86|h
Valdo|Brazil|CM/CAM|86|psg|74 78 87 86 60 68|k
Youri Djorkaeff|France|CAM/ST|88|psg int L1|76 88 84 86 40 72|k
Leonardo|Brazil|LW/CM|87|psg mil|78 82 87 87 62 70|k
Mikel Arteta|Spain|CM/CDM|85|psg ars PL -n|62 77 87 80 74 70|k
Marco Verratti|Italy|CM/CDM|88|psg L1|62 62 89 91 80 66|
Bryan Robson|England|CM|91|mun PL|80 84 84 81 87 90|he
Bobby Charlton|England|CAM/ST|94|mun|85 93 91 89 58 78|ke
Bruno Fernandes|Portugal|CAM/CM|90|mun PL|72 86 91 83 68 77|ke
Juan Sebastián Verón|Argentina|CM|88|mun che int|70 82 92 83 70 82|k
Paul Pogba|France|CM|88|mun|74 82 87 86 68 86|h
Juan Mata|Spain|CAM/RW|86|che mun PL|68 80 88 86 40 56|k
Darren Fletcher|Scotland|CM/CDM|83|mun|72 66 77 74 82 78|e
Lothar Matthäus|Germany|CM/CDM|94|bay int BL|87 89 89 85 89 86|ke
Thiago Alcântara|Spain|CM|89|bay bar liv BL|66 74 91 92 74 66|
Michael Ballack|Germany|CM|91|bay che BL|74 89 86 81 78 89|hk
Mehmet Scholl|Germany|CAM/LW|87|bay BL|78 83 85 88 40 60|k
Thomas Müller|Germany|CAM/ST/RW|90|bay BL|74 88 87 80 56 76|h
Jamal Musiala|Germany|CAM/LW|89|bay BL|84 82 81 93 62 64|
Zé Roberto|Brazil|LW/CM|87|bay rma BL|80 76 86 87 72 74|e
Aleksandar Pavlović|Germany|CDM/CM|84|bay|68 70 85 80 81 78|
David Silva|Spain|CAM/CM|91|mci PL|70 78 93 91 46 58|
Bernardo Silva|Portugal|CM/RW/CAM|90|rma mci L1 PL|74 80 88 92 66 68|e
Colin Bell|England|CM|89|mci|82 86 84 84 72 84|he
Phil Foden|England|CAM/RW/LW|89|mci PL|84 86 86 91 56 60|
Mateo Kovačić|Croatia|CM|86|rma che mci int|77 71 83 88 76 76|
Tijjani Reijnders|Netherlands|CM|87|mil mci|82 82 84 86 72 76|
Rayan Cherki|France|CAM/RW|86|mci L1|76 80 87 91 34 62|
Peter Doherty|Northern Ireland|CAM/ST|88|mci|82 89 84 89 50 76|e
Martin Ødegaard|Norway|CAM/CM|89|ars PL rma|74 80 90 89 62 62|k
Liam Brady|Ireland|CM/CAM|90|ars int|74 84 92 90 54 66|k
Aaron Ramsey|Wales|CM|85|ars|72 78 81 79 70 74|he
Santi Cazorla|Spain|CM/CAM|88|ars LL PL|72 82 89 90 56 62|k
Tomáš Rosický|Czech Republic|CAM/CM|86|ars BL|78 78 86 87 50 60|
Jack Wilshere|England|CM|83|ars|72 72 83 85 62 66|
Kai Havertz|Germany|ST/CAM|85|ars che BL|78 81 79 82 52 74|h
Eberechi Eze|England|CAM/LW|87|ars PL|78 83 83 89 48 68|k
Ray Parlour|England|CM/RW|84|ars PL|80 74 77 76 78 82|e
George Graham|Scotland|CM|83|ars che mun|66 78 82 80 62 72|
Dennis Wise|England|CM|84|che PL|72 74 82 78 76 78|ke
Gustavo Poyet|Uruguay|CM|85|che PL|70 82 78 77 72 82|h
Roberto Di Matteo|Italy|CM|84|che|72 80 80 78 76 76|
Mason Mount|England|CM/CAM|84|che mun|74 79 82 81 60 68|ke
Cole Palmer|England|CAM/RW|89|che mci PL|80 87 87 89 40 64|k
Oscar|Brazil|CAM|84|che|74 78 82 84 56 60|
Alan Hudson|England|CM|85|che ars|72 74 88 87 58 66|
Terry McDermott|England|CM|86|liv|78 83 82 80 74 80|e
Ronnie Whelan|Ireland|CM|86|liv|72 76 83 78 80 78|
Jan Mølby|Denmark|CM|86|liv|52 84 90 80 72 82|k
Georginio Wijnaldum|Netherlands|CM|86|liv psg|77 75 80 83 76 80|h
Dominik Szoboszlai|Hungary|CM/RW/RB|89|liv PL|84 86 87 83 76 82|ke
Alexis Mac Allister|Argentina|CM|88|liv PL|68 80 87 85 80 76|e
Philippe Coutinho|Brazil|CAM/LW|87|liv bar bay int|80 82 85 90 40 62|k
Florian Wirtz|Germany|CAM/LW|89|liv BL|80 82 89 91 50 64|
Ian Callaghan|England|CM/RW|86|liv|80 74 84 82 70 78|e
Dejan Stanković|Serbia|CM|87|int|74 86 83 80 78 82|ke
Nicolò Barella|Italy|CM|88|int|78 77 84 85 80 80|e
Sandro Mazzola|Italy|CAM/ST|92|int|87 89 85 91 52 72|
Wesley Sneijder|Netherlands|CAM|91|int rma|74 88 92 87 50 68|k
Roberto Baggio|Italy|ST/CAM|94|int mil|84 92 90 94 36 58|k
Henrikh Mkhitaryan|Armenia|CM/CAM|86|int mun ars BL|76 80 84 84 66 68|e
Gianni Rivera|Italy|CAM|93|mil|78 86 95 93 40 60|k
Ruud Gullit|Netherlands|CAM/ST/RW|93|mil che PL|86 88 88 89 76 90|he
Manuel Rui Costa|Portugal|CAM|90|mil|74 81 94 90 46 62|k
Zvonimir Boban|Croatia|CAM/CM|88|mil|72 80 90 88 64 76|k
Dejan Savićević|Montenegro|CAM/RW|90|mil|80 86 87 95 34 66|k
Carlo Ancelotti|Italy|CM/CDM|87|mil|66 78 88 80 82 78|
Nils Liedholm|Sweden|CM|90|mil|72 80 92 84 84 82|
Sandro Tonali|Italy|CM/CDM|87|mil PL|80 74 82 80 83 84|e
Zico|Brazil|CAM/ST|94||82 93 92 93 42 64|k
Sócrates|Brazil|CM/CAM|91||70 87 92 86 56 80|hk
Didi|Brazil|CM/CAM|92|rma|70 88 95 88 66 72|k
Gérson|Brazil|CM|91||66 85 95 85 66 70|k
Juninho Pernambucano|Brazil|CM|88|L1|72 86 90 83 70 76|k
Tostão|Brazil|ST/CAM|91||82 88 87 91 36 64|
Toninho Cerezo|Brazil|CM/CDM|88||78 76 85 84 82 80|e
Wolfgang Overath|Germany|CM/CAM|90|BL|72 83 93 88 66 72|k
Günter Netzer|Germany|CM/CAM|90|rma BL|68 87 94 85 60 76|k
Thomas Häßler|Germany|CAM/RW|88|BL|78 83 89 90 46 60|k
Fritz Walter|Germany|CAM/ST|92||80 90 91 89 52 74|e
Andreas Möller|Germany|CAM|88|BL|88 84 86 87 42 66|
Felix Magath|Germany|CM/CAM|86|BL|68 84 88 81 60 70|k
Mario Götze|Germany|CAM|85|bay BL|74 80 85 88 46 60|
Diego Ribas|Brazil|CAM|87|atm BL|76 83 87 89 38 68|k
Christopher Nkunku|France|CAM/ST|86|psg che mil BL|84 84 82 86 58 66|k
Shinji Kagawa|Japan|CAM|84|mun BL|77 78 83 87 48 58|
Krasimir Balakov|Bulgaria|CM/CAM|87|BL|70 85 90 87 50 68|k
Bernd Schneider|Germany|CM/RW|86|BL|70 77 88 85 68 68|k
Juan Román Riquelme|Argentina|CAM|91|bar LL|56 83 94 91 36 72|k
Osvaldo Ardiles|Argentina|CM|88|psg|78 74 87 88 74 66|e
Pablo Aimar|Argentina|CAM|88|LL|78 77 88 92 40 54|
Jorge Burruchaga|Argentina|CM/CAM|88|L1|80 83 86 85 62 72|
Ricardo Bochini|Argentina|CAM|88||70 76 94 91 34 56|
Isco|Spain|CAM/CM|87|rma LL|70 80 86 92 56 62|k
Luis Enrique|Spain|CM/RW/ST|88|rma bar LL|82 84 81 82 74 84|he
Juan Carlos Valerón|Spain|CAM|87|atm LL|62 76 92 89 36 56|
Mikel Merino|Spain|CM|86|ars LL|66 77 82 79 80 84|h
Gaizka Mendieta|Spain|CM/RW|89|bar LL|82 85 87 86 72 80|ke
Rubén Baraja|Spain|CM|87|atm LL|70 84 83 78 80 83|h
Mário Coluna|Portugal|CM|90||76 86 87 82 80 90|e
Maniche|Portugal|CM|86|atm che int|74 84 79 78 78 82|e
João Moutinho|Portugal|CM|85|L1|68 74 87 82 74 68|ke
Tiago Mendes|Portugal|CM|84|che atm L1|68 76 82 79 78 76|h
João Alves|Portugal|CM|85|psg|72 78 87 86 60 66|
Johan Neeskens|Netherlands|CM/CDM|92|bar|82 86 84 83 88 88|e
Willem van Hanegem|Netherlands|CM/CAM|90||62 84 92 84 76 82|
Phillip Cocu|Netherlands|CM/CDM|88|bar LL|70 80 84 80 84 82|he
Rafael van der Vaart|Netherlands|CAM|87|rma BL|66 86 88 85 42 68|k
Gerrie Mühren|Netherlands|CM|86||74 80 86 87 66 70|
Michel Platini|France|CAM|95|L1|78 93 94 90 50 70|hk
Alain Giresse|France|CM/CAM|90|L1|78 84 92 89 60 58|ke
Samir Nasri|France|CAM/LW|85|ars mci L1|76 78 85 88 44 62|
Dimitri Payet|France|CAM/LW|86|L1|74 81 90 88 34 66|k
Yohan Cabaye|France|CM|84|psg L1|66 79 85 78 74 72|k
Abedi Pele|Ghana|CAM|89|L1|86 82 85 92 40 66|
Yoann Gourcuff|France|CAM|85|mil L1|72 80 86 88 42 68|k
Jean-Michel Larqué|France|CM|85|psg L1|70 80 86 80 66 70|k
Paul Gascoigne|England|CAM/CM|90|PL|76 83 88 94 52 78|k
Glenn Hoddle|England|CM/CAM|89|che L1|64 86 95 88 48 66|k
Ray Wilkins|England|CM|86|che mun mil psg|64 76 90 80 74 72|
Alan Ball|England|CM/RW|88|ars|80 78 86 83 74 78|e
Martin Peters|England|CM|89||76 85 85 82 72 78|h
David Platt|England|CM|87|ars|76 86 80 79 68 80|he
Christian Eriksen|Denmark|CM/CAM|87|mun int PL|70 82 90 85 50 58|k
Mousa Dembélé|Belgium|CM|85|PL|74 70 79 90 78 88|
Matt Le Tissier|England|CAM/ST|88|PL|60 91 87 91 28 68|k
Francesco Totti|Italy|CAM/ST|92||74 91 92 89 38 80|k
Giancarlo Antognoni|Italy|CAM/CM|90||78 84 92 88 54 68|k
Claudio Marchisio|Italy|CM|86||74 80 82 81 78 76|e
Ronaldinho|Brazil|LW/CAM|94|bar psg mil LL||k
Franck Ribéry|France|LW|91|bay BL L1||
Ryan Giggs|Wales|LW|91|mun PL||e
Eden Hazard|Belgium|LW|91|che rma PL L1||
Lorenzo Insigne|Italy|LW|86|||
Jack Grealish|England|LW|85|mci||
Neymar|Brazil|LW/CAM|92|bar psg LL L1||k
Sadio Mané|Senegal|LW|90|liv bay PL||e
Christian Pulisic|United States|RW/LW|85|che mil BL||
Lionel Messi|Argentina|RW/ST/CAM|97|bar psg LL||k
Cristiano Ronaldo|Portugal|LW/ST/RW|96|mun rma LL PL||hk
Mohamed Salah|Egypt|RW|92|liv che PL||
David Beckham|England|RW/CM|90|mun rma mil psg PL||ke
Arjen Robben|Netherlands|RW/LW|91|che rma bay BL||
Jesús Navas|Spain|RW/RB|85|mci LL||e
Riyad Mahrez|Algeria|RW|88|mci PL||
Ousmane Dembélé|France|RW/ST|92|bar psg L1 BL||
Bukayo Saka|England|RW|89|ars PL||e
Pedro|Spain|RW/LW|87|bar che LL||e
Paco Gento|Spain|LW|92|rma LL|97 80 86 90 38 70|
Vinícius Júnior|Brazil|LW|91|rma LL|95 84 82 92 32 68|
Gareth Bale|Wales|RW/LW|90|rma PL LL|95 88 85 86 58 80|hk
Ángel Di María|Argentina|RW/LW|89|rma mun psg L1|85 82 88 89 48 66|k
Rodrygo|Brazil|RW/LW|87|rma|88 82 81 88 36 62|
Míchel|Spain|RW/CM|90|rma LL|80 83 91 86 58 70|k
Amancio Amaro|Spain|RW|90|rma LL|87 86 83 91 40 68|
Raymond Kopa|France|RW/CAM|92|rma|84 84 89 94 36 62|
Juanito|Spain|RW/ST|87|rma atm|86 84 79 89 40 72|
Arda Güler|Turkey|CAM/RW|86|rma|72 82 89 88 40 56|k
Lamine Yamal|Spain|RW|93|bar LL|88 86 90 95 36 58|k
Alexis Sánchez|Chile|LW/ST|88|bar ars mun int PL|84 85 81 88 42 74|e
Raphinha|Brazil|LW/RW|91|bar LL|91 88 87 88 56 74|ke
Rivaldo|Brazil|LW/CAM|93|bar mil LL|82 91 88 92 40 76|k
Hristo Stoichkov|Bulgaria|LW/ST|92|bar LL|89 91 84 89 42 82|k
Marc Overmars|Netherlands|LW/RW|89|ars bar PL|94 82 82 89 46 66|
Carles Rexach|Spain|RW|86|bar|80 82 88 86 34 60|k
Maxi Rodríguez|Argentina|RW|85|atm liv|78 83 80 81 56 72|
José Antonio Reyes|Spain|LW/RW|84|ars rma atm|88 80 80 86 38 64|k
Yannick Carrasco|Belgium|LW|85|atm L1|88 79 79 87 48 66|
Simão Sabrosa|Portugal|LW/RW|86|bar atm|84 82 83 86 42 62|k
João Félix|Portugal|LW/ST|84|atm che bar mil|80 81 81 86 36 62|
Ángel Correa|Argentina|RW/ST|83|atm|80 80 78 86 44 66|
Giuliano Simeone|Argentina|RW|83|atm|86 74 76 79 64 76|e
Paulo Futre|Portugal|LW|90|atm mil|92 80 84 94 34 66|
Enrique Collar|Spain|LW|87|atm|88 80 82 87 38 64|
Lucas Moura|Brazil|RW|84|psg|91 80 77 87 38 64|
Mustapha Dahleb|Algeria|LW/RW|87|psg|82 83 84 90 36 64|
Désiré Doué|France|RW/LW|89|psg L1|86 82 83 92 52 70|
Bradley Barcola|France|LW|87|liv psg L1|92 81 79 87 44 62|
David Ginola|France|LW|89|psg PL L1|82 83 87 92 32 76|k
Khvicha Kvaratskhelia|Georgia|LW|91|psg L1|87 86 86 92 56 76|
Ezequiel Lavezzi|Argentina|LW/RW|84|psg|86 78 78 86 42 74|e
Nenê|Brazil|LW/CAM|84|psg L1 -n|76 82 83 86 34 68|k
George Best|Northern Ireland|RW/LW|94|mun|92 90 84 96 46 70|
Andrei Kanchelskis|Russia|RW|86|mun PL|93 82 76 83 50 78|
Nani|Portugal|RW/LW|86|mun|86 82 81 87 38 66|
Steve Coppell|England|RW|86|mun|86 77 82 83 64 74|e
Marcus Rashford|England|LW/ST|86|mun bar|91 84 78 85 42 74|k
Park Ji-sung|South Korea|LW/CM|84|mun|82 74 78 79 76 78|e
Bryan Mbeumo|Cameroon|RW/ST|86|mun PL|85 84 82 83 52 74|k
Uli Hoeneß|Germany|RW/ST|88|bay BL|92 84 81 84 44 74|
Michael Olise|France|RW|92|bay BL|84 87 92 92 44 64|k
Mario Basler|Germany|RW|87|bay BL|78 87 89 86 34 66|k
Leroy Sané|Germany|LW/RW|87|mci bay BL|92 83 82 87 36 68|
Kingsley Coman|France|LW/RW|87|psg bay BL|92 78 80 88 34 58|
Serge Gnabry|Germany|RW/LW|86|bay BL|84 85 79 85 42 68|
Luis Díaz|Colombia|LW|89|liv bay BL PL|91 84 80 88 44 78|e
Karl-Heinz Rummenigge|Germany|ST/RW/LW|93|bay int BL|91 92 82 91 38 80|
Douglas Costa|Brazil|LW/RW|85|bay|92 80 80 87 40 62|
Raheem Sterling|England|LW/RW|88|mci liv che ars PL|91 81 80 88 44 64|
Mike Summerbee|England|RW|85|mci|83 78 84 82 46 80|
Dennis Tueart|England|LW|85|mci|85 85 77 82 40 72|
Jérémy Doku|Belgium|LW|87|mci PL|94 72 79 94 38 66|
Robinho|Brazil|LW/ST|86|rma mci mil|87 80 80 91 28 58|
Antoine Semenyo|Ghana|LW/RW|86|mci PL|88 84 76 84 52 82|
Freddie Ljungberg|Sweden|RW/LW|87|ars PL|86 83 79 83 60 74|e
Theo Walcott|England|RW|84|ars|95 80 74 80 36 64|
David Rocastle|England|RW/CM|85|ars mci che|80 78 82 87 64 74|
Robert Pirès|France|LW|91|ars PL L1|80 86 90 90 44 66|k
Gabriel Martinelli|Brazil|LW|85|ars|90 80 77 84 50 70|e
Leandro Trossard|Belgium|LW|85|ars|77 84 82 84 42 60|
Joe Cole|England|LW/CAM|86|che liv|78 80 82 90 42 58|
Willian|Brazil|RW/LW|85|che ars|83 79 82 86 48 60|ke
Pedro Neto|Portugal|RW/LW|85|che|91 76 80 85 48 62|
Estêvão|Brazil|RW|85|che|87 80 80 89 34 54|
Damien Duff|Ireland|LW/RW|87|che PL|85 77 82 89 46 64|
Florent Malouda|France|LW|85|che L1|82 81 80 83 52 80|
André Schürrle|Germany|LW/RW|82|che BL|82 81 76 80 36 66|
Steve McManaman|England|RW/CM|87|liv rma mci PL|82 76 87 91 48 64|
Steve Heighway|Ireland|LW|86|liv|88 78 82 85 38 66|
John Barnes|England|LW|91|liv PL|85 85 86 92 42 80|k
Harry Kewell|Australia|LW|84|liv PL|82 81 81 86 40 68|
Ray Houghton|Ireland|RW|84|liv|76 76 82 81 62 70|e
Dirk Kuyt|Netherlands|RW/ST|85|liv|72 82 77 76 62 84|he
Cody Gakpo|Netherlands|LW/ST|86|liv|83 85 81 84 46 77|
Diogo Jota|Portugal|LW/ST|86|liv|83 86 77 84 56 74|h
Peter Thompson|England|LW|85|liv|87 74 80 89 34 64|
Jair da Costa|Brazil|RW|88|int|94 83 78 87 34 66|
Mario Corso|Italy|LW|89|int|74 84 91 90 36 58|k
Ivan Perišić|Croatia|LW|86|int bay BL|82 83 80 82 58 82|he
Antonio Candreva|Italy|RW|82|int|78 79 81 79 52 66|k
Álvaro Recoba|Uruguay|LW/CAM|86|int|82 87 85 88 28 60|k
Kylian Mbappé|France|ST/LW|94|psg rma L1 LL||
Roberto Donadoni|Italy|RW/LW|90|mil|82 78 89 90 56 68|
Rafael Leão|Portugal|LW|88|mil|92 82 80 90 30 78|
Kurt Hamrin|Sweden|RW|89|mil|89 88 80 90 32 62|
Stephan El Shaarawy|Italy|LW|82|mil|84 78 76 81 42 60|
Garrincha|Brazil|RW|94||93 85 86 97 34 68|
Jairzinho|Brazil|RW/ST|92||92 90 80 90 42 84|
Roberto Rivellino|Brazil|LW/CAM|92||80 90 91 93 42 72|k
Mário Zagallo|Brazil|LW|87||82 76 83 82 66 74|e
Pierre Littbarski|Germany|RW/LW|89|BL|84 82 85 92 40 58|
Helmut Rahn|Germany|RW|90||86 91 78 86 34 82|
Jürgen Grabowski|Germany|RW/LW|88|BL|80 80 89 88 50 66|
Lukas Podolski|Germany|LW/ST|86|bay ars int BL|80 90 78 79 38 80|k
Marco Reus|Germany|LW/CAM/RW|89|BL|86 87 86 87 44 62|k
Jadon Sancho|England|RW/LW|85|mun che BL|82 75 84 90 36 58|
Allan Simonsen|Denmark|RW/ST|91|bar BL|90 88 84 91 34 58|
Cha Bum-kun|South Korea|RW/ST|88|BL|93 87 77 84 38 82|h
Jefferson Farfán|Peru|RW|84|BL|88 78 78 83 44 78|
René Houseman|Argentina|RW|87||88 80 80 92 30 52|
Ariel Ortega|Argentina|RW/CAM|87||80 80 84 93 28 58|k
Claudio Caniggia|Argentina|LW/ST/RW|88||96 83 77 87 30 66|
Daniel Bertoni|Argentina|RW|87||84 87 80 86 34 74|
Cristian González|Argentina|LW|86|int|82 78 86 83 58 74|ke
Claudio López|Argentina|LW/ST|86|LL|94 84 76 83 32 72|
Félix Loustau|Argentina|LW|88||86 80 85 90 54 68|e
Joaquín|Spain|RW|86|LL|84 77 84 88 40 64|
Nico Williams|Spain|LW|88|LL|94 78 81 89 38 66|
Ricardo Quaresma|Portugal|RW/LW|85|bar int che|83 80 84 90 30 64|k
Sérgio Conceição|Portugal|RW|86|int|82 82 84 83 58 78|k
José Augusto|Portugal|RW|88||85 86 82 86 42 70|
António Simões|Portugal|LW|87||84 77 86 87 48 60|
Fernando Chalana|Portugal|LW|88|L1|85 78 84 94 38 58|
Johnny Rep|Netherlands|RW/ST|88|L1|87 87 78 83 38 76|h
René van de Kerkhof|Netherlands|RW/LW|87||90 80 81 84 52 78|e
Rob Rensenbrink|Netherlands|LW/ST|91||85 88 86 93 32 66|k
Piet Keizer|Netherlands|LW|90||80 85 89 91 34 72|
Memphis Depay|Netherlands|LW/ST|86|mun bar atm L1|82 85 82 86 32 76|k
Boudewijn Zenden|Netherlands|LW|83|bar che liv|86 78 80 80 58 68|
Xavi Simons|Netherlands|CAM/LW|85|psg BL|82 79 82 88 48 60|
Sylvain Wiltord|France|RW/ST|85|ars L1|84 83 78 82 42 74|
Dominique Rocheteau|France|RW/ST|89|psg L1|88 86 80 89 34 66|
Didier Six|France|LW|85|L1 BL|86 80 78 85 34 66|
Mathieu Valbuena|France|RW/CAM|84|L1|78 76 85 85 42 56|k
Ludovic Giuly|France|RW|86|bar psg L1|88 82 79 85 44 56|e
Chris Waddle|England|RW/LW|89|L1 PL|80 81 88 92 32 68|k
Stanley Matthews|England|RW|93||88 76 90 97 32 62|
Tom Finney|England|RW/LW|93||89 88 88 93 44 70|
Anthony Gordon|England|LW|85|bar PL|92 78 78 84 56 72|e
Son Heung-min|South Korea|LW/ST|90|PL BL|88 90 82 86 42 70|
Bruno Conti|Italy|RW|90||84 79 88 92 44 62|
Franco Causio|Italy|RW|88|int|80 82 88 90 46 62|
Mauro Camoranesi|Italy|RW|86||76 78 84 86 58 74|
Angelo Domenghini|Italy|RW|87|int|88 85 78 82 50 76|e
Federico Chiesa|Italy|RW/LW|86|liv|90 82 78 85 46 72|
Gigi Riva|Italy|LW/ST|93||89 95 74 85 36 86|h
Giuseppe Signori|Italy|LW/ST|88||88 91 80 85 28 62|k
Roberto Bettega|Italy|LW/ST|89||78 88 81 83 44 80|h
Pelé|Brazil|ST/CAM|97|||h
Ronaldo Nazário|Brazil|ST|96|rma bar int mil LL||
Karim Benzema|France|ST|92|rma LL L1||
Didier Drogba|Ivory Coast|ST|91|che PL L1||h
Jamie Vardy|England|ST|87|PL||e
Olivier Giroud|France|ST|84|ars che mil||h
Robert Lewandowski|Poland|ST|93|bay bar BL LL||h
Harry Kane|England|ST|93|bay PL BL||hk
Anthony Martial|France|LW/ST|83|mun||
Ferenc Puskás|Hungary|ST/CAM|95|rma LL|82 97 88 90 34 74|k
Raúl|Spain|ST/LW|92|rma LL BL|82 91 84 88 44 70|
Hugo Sánchez|Mexico|ST|91|rma atm LL|84 94 74 84 32 74|h
Emilio Butragueño|Spain|ST|90|rma LL|84 88 82 90 32 60|
Ruud van Nistelrooy|Netherlands|ST|91|mun rma PL LL|78 94 70 80 34 82|h
Santillana|Spain|ST|88|rma LL|78 87 68 72 36 82|h
Iván Zamorano|Chile|ST|88|rma int LL|80 87 68 74 44 84|he
Davor Šuker|Croatia|ST|89|rma ars LL|76 91 81 85 28 72|k
Gonzalo Higuaín|Argentina|ST|88|rma che mil|78 89 72 81 28 76|
Fernando Morientes|Spain|ST|87|rma liv LL L1|72 86 74 77 34 82|h
Luis Suárez|Uruguay|ST|93|liv bar atm LL PL|82 92 83 88 48 84|k
Samuel Eto'o|Cameroon|ST/RW|92|rma bar int che LL|94 91 79 88 42 78|e
Romário|Brazil|ST|94|bar LL|88 95 78 92 24 62|
Zlatan Ibrahimović|Sweden|ST|92|bar psg mun int mil L1|74 91 83 88 32 90|hk
Patrick Kluivert|Netherlands|ST|89|bar mil LL|79 87 80 84 34 82|h
Henrik Larsson|Sweden|ST|88|bar mun|82 88 79 83 42 76|he
Thierry Henry|France|ST/LW|94|ars bar PL|95 92 84 92 38 78|k
David Villa|Spain|ST/LW|90|bar atm LL|85 91 80 86 36 66|k
Antoine Griezmann|France|ST/RW/CAM|91|atm bar LL|80 88 88 88 58 72|ke
Fernando Torres|Spain|ST|90|atm liv che mil PL LL|91 88 73 84 32 76|
Sergio Agüero|Argentina|ST|92|atm mci bar PL LL|87 92 78 89 28 74|
Diego Forlán|Uruguay|ST|89|mun atm int LL|80 90 80 82 36 74|k
Radamel Falcao|Colombia|ST|90|atm mun che LL L1|79 91 66 80 40 82|h
Diego Costa|Spain|ST|88|atm che PL|80 87 66 77 44 90|h
Christian Vieri|Italy|ST|90|atm int mil|80 91 66 76 38 92|h
José Eulogio Gárate|Spain|ST|87|atm LL|78 87 76 82 34 70|
Julián Alvarez|Argentina|ST/RW|89|mci atm LL|84 87 80 85 58 76|ke
Álvaro Morata|Spain|ST|85|rma che atm mil|82 82 73 78 36 76|h
Mario Mandžukić|Croatia|ST|86|mil bay atm BL|72 83 70 74 54 88|he
Kiko Narváez|Spain|ST|86|atm|70 82 82 86 32 76|h
Jimmy Floyd Hasselbaink|Netherlands|ST|88|atm che PL|85 92 72 77 34 84|k
Rubén Ayala|Argentina|RW/ST|86|atm|86 84 78 86 34 70|
Edinson Cavani|Uruguay|ST|90|psg mun L1|78 89 70 79 56 82|he
George Weah|Liberia|ST|92|psg mil che mci L1|92 90 76 90 38 86|h
Pauleta|Portugal|ST|88|psg L1|79 91 70 81 28 72|
Nicolas Anelka|France|ST|88|ars rma psg liv mci che PL|92 87 76 86 30 74|
Carlos Bianchi|Argentina|ST|89|psg L1|80 92 72 80 26 76|h
Mauro Icardi|Argentina|ST|87|int psg|76 88 66 76 34 77|h
Gonçalo Ramos|Portugal|ST|84|mil psg|78 83 70 78 48 77|he
Denis Law|Scotland|ST|93|mun mci|86 93 80 88 40 78|h
Wayne Rooney|England|ST/CAM|91|mun PL|82 90 85 85 52 86|ke
Eric Cantona|France|ST/CAM|91|mun PL|76 89 88 89 38 84|h
Andy Cole|England|ST|88|mun ars mci PL|88 88 74 80 32 74|
Dwight Yorke|Trinidad and Tobago|ST|87|mun PL|83 86 79 85 36 76|h
Ole Gunnar Solskjær|Norway|ST|86|mun PL|78 89 74 78 34 66|
Robin van Persie|Netherlands|ST|90|ars mun PL|76 91 84 87 34 74|k
Carlos Tévez|Argentina|ST|89|mun mci PL|82 88 79 87 48 84|e
Mark Hughes|Wales|ST|88|mun bar bay che PL|72 88 76 80 42 90|h
Dimitar Berbatov|Bulgaria|ST|87|mun BL PL L1|66 85 84 90 32 74|h
Teddy Sheringham|England|ST|87|mun PL|60 86 86 82 38 74|h
Tommy Taylor|England|ST|88|mun|80 88 72 76 36 88|h
Gerd Müller|Germany|ST|95|bay BL|84 98 72 84 30 82|h
Giovane Élber|Brazil|ST|88|bay mil BL|82 88 75 83 30 78|h
Roy Makaay|Netherlands|ST|89|bay LL BL|84 91 74 81 30 74|
Miroslav Klose|Germany|ST|90|bay BL|80 88 73 79 40 82|he
Jürgen Klinsmann|Germany|ST|91|bay int PL BL L1|87 90 75 82 38 82|h
Mario Gómez|Germany|ST|87|bay BL|74 88 60 71 32 86|h
Luca Toni|Italy|ST|88|bay|68 90 66 71 36 87|h
Claudio Pizarro|Peru|ST|87|bay che BL|72 87 79 82 34 82|h
Erling Haaland|Norway|ST|93|mci PL BL|91 95 68 80 45 91|h
Edin Džeko|Bosnia and Herzegovina|ST|88|mci int BL|64 88 78 80 38 84|h
Gabriel Jesus|Brazil|ST/LW|84|bar mci ars|82 80 77 85 44 74|e
Francis Lee|England|ST|87|mci|82 88 76 82 36 82|k
Emmanuel Adebayor|Togo|ST|86|ars mci rma L1|82 84 71 78 38 82|h
Mario Balotelli|Italy|ST|84|int mci mil liv|78 87 70 82 24 82|k
Omar Marmoush|Egypt|ST/LW|86|mci BL|89 84 79 85 34 68|k
Dennis Bergkamp|Netherlands|ST/CAM|93|ars int PL|78 91 91 93 38 74|
Ian Wright|England|ST|90|ars PL|89 91 72 84 32 74|
Kanu|Nigeria|ST|86|ars int PL|66 82 82 90 32 76|h
Pierre-Emerick Aubameyang|Gabon|ST|88|ars bar che mil BL|95 88 74 80 34 68|
Alexandre Lacazette|France|ST|86|ars L1|79 87 77 83 42 74|k
Viktor Gyökeres|Sweden|ST|87|ars|87 88 72 80 38 90|e
Alan Smith|England|ST|84|ars|66 83 72 72 40 80|h
Ted Drake|England|ST|88|ars|85 91 66 76 40 90|h
Gianfranco Zola|Italy|ST/CAM|90|che PL|80 86 89 92 34 58|k
Jimmy Greaves|England|ST|92|che mil|88 96 76 90 26 66|
Andriy Shevchenko|Ukraine|ST|93|mil che|89 94 80 87 40 80|
Gianluca Vialli|Italy|ST|89|che|81 89 79 83 42 82|he
Hernán Crespo|Argentina|ST|89|int che mil|80 91 71 80 34 80|h
Eidur Gudjohnsen|Iceland|ST|85|che bar|72 84 82 83 36 76|
Peter Osgood|England|ST|88|che|72 88 80 84 38 84|h
Kerry Dixon|England|ST|85|che|82 87 66 72 30 82|h
João Pedro|Brazil|ST/CAM|86|che PL|80 84 81 86 46 78|k
Bobby Tambling|England|ST/LW|86|che|85 88 72 78 32 72|
Roberto Firmino|Brazil|ST/CAM|88|liv PL|76 84 82 88 62 78|e
Kenny Dalglish|Scotland|ST/CAM|94|liv|78 91 92 92 42 74|
Ian Rush|Wales|ST|92|liv PL|87 95 74 82 52 76|e
Robbie Fowler|England|ST|89|liv mci PL|80 93 74 82 28 68|
Michael Owen|England|ST|90|liv rma mun PL|95 90 72 85 28 62|
Kevin Keegan|England|ST/RW|91|liv BL|87 87 83 88 48 76|e
Roger Hunt|England|ST|89|liv|84 91 74 80 40 80|e
Ian St John|Scotland|ST|86|liv|76 84 80 81 42 76|h
Peter Beardsley|England|ST/CAM|89|liv mun mci PL|80 85 87 91 40 66|
John Aldridge|Ireland|ST|87|liv LL|78 91 70 75 34 74|h
Daniel Sturridge|England|ST|84|liv che mci|85 85 72 84 26 66|
Alexander Isak|Sweden|ST|88|liv PL|86 87 74 86 36 72|
Hugo Ekitiké|France|ST|87|liv psg PL|86 84 76 86 40 74|
John Toshack|Wales|ST|86|liv|66 85 72 70 38 88|h
Diego Milito|Argentina|ST|90|int|80 91 77 83 40 78|
Adriano|Brazil|ST|90|int|85 93 72 84 28 92|k
Lautaro Martínez|Argentina|ST|90|int|82 89 76 86 48 84|he
Giuseppe Meazza|Italy|ST/CAM|94|int mil|87 94 86 93 38 74|
Roberto Boninsegna|Italy|ST|89|int|80 91 72 78 34 82|h
Alessandro Altobelli|Italy|ST|89|int|80 90 74 80 32 76|h
Romelu Lukaku|Belgium|ST|87|int che mun PL|83 87 74 77 38 86|h
Marcus Thuram|France|ST|87|int BL|88 84 76 82 40 85|h
Marco van Basten|Netherlands|ST|95|mil|84 96 82 91 32 80|h
Filippo Inzaghi|Italy|ST|89|mil|80 92 62 74 26 68|h
Gunnar Nordahl|Sweden|ST|93|mil|80 96 72 78 40 95|h
Jean-Pierre Papin|France|ST|91|mil bay L1|88 95 74 82 30 72|
José Altafini|Brazil|ST|90|mil|84 92 72 84 28 80|h
Oliver Bierhoff|Germany|ST|87|mil|66 87 66 66 40 90|h
Alexandre Pato|Brazil|ST|85|mil che|90 84 73 84 28 68|
Pierino Prati|Italy|ST/LW|88|mil|86 89 72 80 30 80|h
Daniele Massaro|Italy|ST|86|mil|82 85 76 78 58 78|e
Bebeto|Brazil|ST|90|LL|85 91 81 88 30 58|
Careca|Brazil|ST|91||86 91 77 87 32 78|
Vavá|Brazil|ST|90|atm|82 91 70 80 36 88|h
Leônidas|Brazil|ST|91||90 92 74 90 28 72|h
Ademir de Menezes|Brazil|ST|90||90 92 78 88 28 70|
Uwe Seeler|Germany|ST|92|BL|82 93 77 82 46 84|he
Rudi Völler|Germany|ST|90|BL L1|86 90 77 83 38 76|h
Klaus Fischer|Germany|ST|88|BL|76 90 68 74 32 82|h
Jupp Heynckes|Germany|ST/LW|90|BL|88 92 78 84 36 74|
Horst Hrubesch|Germany|ST|86|BL|58 87 64 62 38 94|h
Ulf Kirsten|Germany|ST|88|BL|82 90 68 77 36 82|h
Aílton|Brazil|ST|86|BL -n|84 90 72 80 24 80|
Klaas-Jan Huntelaar|Netherlands|ST|87|rma mil BL|68 90 68 74 32 78|h
Grafite|Brazil|ST|85|BL|80 86 68 80 30 84|h
Anthony Yeboah|Ghana|ST|87|BL PL|82 91 66 80 28 86|h
Stéphane Chapuisat|Switzerland|ST/LW|87|BL|82 85 79 85 36 74|
Jan Koller|Czech Republic|ST|85|BL L1|48 84 72 68 44 92|h
Timo Werner|Germany|ST/LW|83|che BL|90 80 71 80 34 66|
Mario Kempes|Argentina|ST/LW|93|LL|86 93 80 90 36 84|
Gabriel Batistuta|Argentina|ST|93|int|84 96 74 82 34 87|hk
Omar Sívori|Argentina|ST/CAM|92||80 90 87 95 30 62|
Jorge Valdano|Argentina|ST|87|rma LL|80 86 77 81 40 80|h
Javier Saviola|Argentina|ST|85|bar rma|85 85 74 85 26 56|
Telmo Zarra|Spain|ST|92|LL|80 95 66 76 36 86|h
Quini|Spain|ST|89|bar LL|78 92 74 80 32 76|h
Mikel Oyarzabal|Spain|LW/ST|87|LL|78 86 83 83 50 72|k
Iago Aspas|Spain|ST/RW|86|liv LL|78 86 83 85 38 62|k
Frédéric Kanouté|Mali|ST|87|LL PL|78 87 78 84 34 84|h
Luís Fabiano|Brazil|ST|87|LL|78 88 70 80 34 82|h
Diego Tristán|Spain|ST|86|LL|74 88 74 84 28 74|
Gerard Moreno|Spain|ST/RW|85|LL|74 86 80 83 36 70|k
Eusébio|Portugal|ST|95||93 96 81 91 38 84|k
Fernando Gomes|Portugal|ST|89||78 92 68 78 32 78|h
Nuno Gomes|Portugal|ST|84||76 83 76 79 32 68|h
José Águas|Portugal|ST|88||78 90 70 76 34 82|h
José Torres|Portugal|ST|86||56 87 66 64 38 92|h
David Trezeguet|France|ST|90|L1|76 94 66 76 28 78|h
Just Fontaine|France|ST|92|L1|86 96 74 85 28 72|
Djibril Cissé|France|ST|84|liv L1|91 85 66 76 30 80|
Lisandro López|Argentina|ST|85|L1|78 86 77 82 42 78|
Josip Skoblar|Croatia|ST/LW|89|L1|86 93 74 82 30 76|
Salif Keïta|Mali|ST|89|L1|87 90 79 90 28 70|
Bernard Lacombe|France|ST|88|L1|78 91 74 78 28 72|h
Hervé Revelli|France|ST|87|L1|80 90 70 76 30 78|h
André-Pierre Gignac|France|ST|84|L1|74 86 70 77 32 82|h
Alen Bokšić|Croatia|ST|87|L1|86 83 78 85 38 84|h
Alan Shearer|England|ST|93|PL|80 95 77 80 44 90|hk
Gary Lineker|England|ST|91|bar LL|90 94 72 81 28 70|
Geoff Hurst|England|ST|89||78 90 75 77 38 86|h
Nat Lofthouse|England|ST|89||78 91 66 72 38 93|h
Les Ferdinand|England|ST|86|PL|84 86 68 76 34 86|h
Ollie Watkins|England|ST|85|PL|85 83 73 80 44 78|e
Paolo Rossi|Italy|ST|92|mil|85 93 77 86 30 64|
Alessandro Del Piero|Italy|ST/LW/CAM|92||82 90 89 92 34 66|k
Salvatore Schillaci|Italy|ST|86|int|86 87 70 80 28 72|
Silvio Piola|Italy|ST|91||82 94 70 80 34 90|h
Ciro Immobile|Italy|ST|86|BL|84 87 70 80 36 76|
Antonio Di Natale|Italy|ST/LW|88||82 90 81 87 28 60|k
Francesco Graziani|Italy|ST|86||80 86 74 78 40 82|he
`;
