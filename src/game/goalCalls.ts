/**
 * What the big screen shouts when a player scores or saves. Famous names get their own nickname
 * or chant and a matching effect; everyone else gets "Goal scored by ...".
 * Keys are the exact player names used in the squads.
 */
export type GoalFx =
  | "paper" // ticker tape
  | "samba" // ticker tape in Brazil colours
  | "halo" // golden rays behind the scorer
  | "leap" // jump, spin and a landing shockwave
  | "pearl" // lights out, one glowing pearl
  | "fire" // rising embers
  | "ice" // drifting frost
  | "flash"; // speed streaks

const GOAL_CALLS: Record<string, [title: string, fx: GoalFx]> = {
  // The three headline acts
  "Lionel Messi": ["It's GOAT time!", "halo"],
  "Cristiano Ronaldo": ["Siuuuuu!", "leap"],
  Pelé: ["Black Pearl strikes!", "pearl"],

  // Forwards and wingers
  "Diego Maradona": ["The Golden Boy!", "halo"],
  "Ronaldo Nazário": ["O Fenômeno!", "flash"],
  Ronaldinho: ["Joga bonito!", "samba"],
  Neymar: ["Samba time!", "samba"],
  "Neymar Jr": ["Samba time!", "samba"],
  "Vinícius Júnior": ["Baila, Vini!", "samba"],
  Rodrygo: ["Rayo strikes!", "flash"],
  "Kylian Mbappé": ["Ninja Turtle strikes!", "flash"],
  "Erling Haaland": ["The Terminator!", "fire"],
  "Thierry Henry": ["Va va voom!", "flash"],
  "Zlatan Ibrahimović": ["I am Zlatan!", "fire"],
  "Karim Benzema": ["Karim the Dream!", "halo"],
  "Robert Lewandowski": ["Lewangoalski!", "fire"],
  "Harry Kane": ["HurriKane hits!", "flash"],
  "Didier Drogba": ["King Didier!", "fire"],
  "Jamie Vardy": ["Vardy's having a party!", "paper"],
  "Olivier Giroud": ["The Scorpion stings!", "fire"],
  "Anthony Martial": ["Tony Martial strikes!", "flash"],
  "Mohamed Salah": ["The Egyptian King!", "halo"],
  "Sadio Mané": ["The Lion of Teranga!", "fire"],
  "David Beckham": ["Bend it like Beckham!", "paper"],
  "Arjen Robben": ["Cuts inside. Of course!", "flash"],
  "Franck Ribéry": ["Kaiser Franck!", "fire"],
  "Ryan Giggs": ["The Welsh Wizard!", "halo"],
  "Eden Hazard": ["Hazard warning!", "flash"],
  "Lorenzo Insigne": ["Il Magnifico!", "halo"],
  "Jack Grealish": ["Super Jack!", "paper"],
  "Christian Pulisic": ["Captain America!", "paper"],
  "Riyad Mahrez": ["The Desert Fox!", "fire"],
  "Ousmane Dembélé": ["The Mosquito stings!", "flash"],
  "Bukayo Saka": ["Starboy shines!", "halo"],
  "Lamine Yamal": ["The kid does it again!", "halo"],
  "Gareth Bale": ["The Cannon fires!", "fire"],
  "Son Heung-min": ["Nice one, Sonny!", "paper"],
  "Khvicha Kvaratskhelia": ["Kvaradona!", "flash"],
  "Luis Suárez": ["El Pistolero!", "fire"],
  "Edinson Cavani": ["El Matador!", "fire"],
  "Carlos Tévez": ["El Apache!", "fire"],
  "Diego Milito": ["El Príncipe!", "halo"],
  "Radamel Falcao": ["El Tigre!", "fire"],
  "Sergio Agüero": ["Agüerooooo!", "paper"],
  "Gabriel Batistuta": ["Batigol!", "fire"],
  "Hernán Crespo": ["Valdanito!", "paper"],
  "Samuel Eto'o": ["The Lion roars!", "fire"],
  "Wayne Rooney": ["Wazza wallops it!", "fire"],
  "Michael Owen": ["The Boy Wonder!", "flash"],
  "Ruud van Nistelrooy": ["Van the Man!", "paper"],
  "Robin van Persie": ["The Flying Dutchman!", "flash"],
  "Dennis Bergkamp": ["The Iceman!", "ice"],
  "Dimitar Berbatov": ["Berba magic!", "ice"],
  "Edin Džeko": ["The Bosnian Diamond!", "ice"],
  "Andriy Shevchenko": ["Sheva!", "flash"],
  "Alessandro Del Piero": ["Pinturicchio!", "halo"],
  "Roberto Baggio": ["The Divine Ponytail!", "halo"],
  "David Trezeguet": ["Trezegol!", "paper"],
  "Filippo Inzaghi": ["Super Pippo!", "paper"],
  "Francesco Totti": ["The King of Rome!", "halo"],
  "Antoine Griezmann": ["The Little Prince!", "halo"],
  "David Villa": ["El Guaje!", "fire"],
  Raúl: ["The Angel of Madrid!", "halo"],
  "Roberto Firmino": ["Bobby Dazzler!", "samba"],
  "Mario Mandžukić": ["Super Mario!", "paper"],
  "Mario Götze": ["Super Mario!", "paper"],
  "Thomas Müller": ["Raumdeuter!", "paper"],
  "Ricardo Quaresma": ["Trivela time!", "flash"],

  // Midfielders
  "Zinedine Zidane": ["Zizou magic!", "halo"],
  "Johan Cruyff": ["Total Football!", "halo"],
  "Andrés Iniesta": ["The Illusionist!", "pearl"],
  Xavi: ["The Puppet Master!", "halo"],
  "Luka Modrić": ["Maestro Modrić!", "halo"],
  "Toni Kroos": ["Ice-cold Kroos!", "ice"],
  "Kevin De Bruyne": ["KDB unlocks it!", "flash"],
  "Frank Lampard": ["Super Frank!", "paper"],
  "Steven Gerrard": ["Captain Fantastic!", "fire"],
  "Paul Scholes": ["The Ginger Prince!", "fire"],
  "Arturo Vidal": ["King Arthur!", "fire"],
  "Ivan Rakitić": ["Raketa!", "flash"],
  "Bastian Schweinsteiger": ["Fussballgott!", "paper"],
  "James Milner": ["Not so boring Milner!", "paper"],
  "Jude Bellingham": ["Hey Jude!", "halo"],
  "Andrea Pirlo": ["The Architect!", "ice"],
  Kaká: ["Ricky Kaká glides in!", "halo"],
  "Wesley Sneijder": ["The Sniper!", "flash"],
  "Juan Román Riquelme": ["The last number 10!", "halo"],
  "Jay-Jay Okocha": ["So good they named him twice!", "paper"],
  "Pablo Aimar": ["El Payaso!", "paper"],
  "Paul Pogba": ["Pogboom!", "fire"],
  "Clarence Seedorf": ["Il Professore!", "halo"],
  "Pavel Nedvěd": ["The Czech Cannon!", "fire"],
  "Juan Sebastián Verón": ["La Brujita!", "pearl"],
  "Radja Nainggolan": ["Ninja strikes!", "flash"],
  "Gennaro Gattuso": ["Ringhio growls!", "fire"],
  "Javier Mascherano": ["El Jefecito!", "fire"],
  "Sergio Busquets": ["The Octopus of Badia!", "pearl"],
  "N'Golo Kanté": ["Kanté is everywhere!", "flash"],
  "Claude Makélélé": ["The Makélélé role? Goals!", "paper"],
  Casemiro: ["Case closed!", "fire"],
  "Roy Keane": ["Keano!", "fire"],
  Fabinho: ["The Lighthouse!", "halo"],
  "Declan Rice": ["Rice, Rice, baby!", "ice"],

  // Defenders
  "Paolo Maldini": ["Il Capitano!", "halo"],
  "Franco Baresi": ["Il Piscinin!", "halo"],
  "Franz Beckenbauer": ["Der Kaiser!", "halo"],
  "Roberto Carlos": ["The Bullet Man!", "flash"],
  Cafu: ["Il Pendolino!", "flash"],
  "Javier Zanetti": ["El Tractor!", "fire"],
  "Fabio Cannavaro": ["The Berlin Wall!", "ice"],
  "Virgil van Dijk": ["Big Virg rises!", "ice"],
  "Sergio Ramos": ["Captain Clutch!", "fire"],
  "John Terry": ["Captain, leader, legend!", "paper"],
  "Rio Ferdinand": ["Rolls-Royce Rio!", "ice"],
  "Gerard Piqué": ["Piquenbauer!", "halo"],
  "Thiago Silva": ["O Monstro!", "samba"],
  "Antonio Rüdiger": ["Rüdi runs wild!", "fire"],
  "Harry Maguire": ["Slabhead scores!", "paper"],
  "Carles Puyol": ["Tarzan roars!", "fire"],
  "Patrice Evra": ["I love this game!", "paper"],
  "Trent Alexander-Arnold": ["The Scouser in our team!", "paper"],
  "Andrew Robertson": ["Robbo bombs forward!", "flash"],
  "Luke Shaw": ["Shawberto Carlos!", "samba"],
  "Nacho Monreal": ["Nacho average goal!", "paper"],
};

const SAVE_CALLS: Record<string, string> = {
  "Gianluigi Buffon": "Superman says no!",
  "Manuel Neuer": "The Sweeper Keeper!",
  "Iker Casillas": "San Iker!",
  "Petr Čech": "The helmet holds firm!",
  "Peter Schmeichel": "The Great Dane!",
  "Emiliano Martínez": "Dibu says no!",
  "Thibaut Courtois": "Tower of Thibaut!",
  "Lev Yashin": "The Black Spider!",
  "Gianluigi Donnarumma": "Gigio the giant!",
  "René Higuita": "El Loco!",
  "Jens Lehmann": "Mad Jens!",
};

export const GOAL_CALL_NAMES = Object.keys(GOAL_CALLS);
export const SAVE_CALL_NAMES = Object.keys(SAVE_CALLS);

export function goalCall(name: string | undefined): { title: string; fx: GoalFx; special: boolean } {
  const own = name ? GOAL_CALLS[name] : undefined;
  if (own) return { title: own[0], fx: own[1], special: true };
  return { title: name ? `Goal scored by ${name}` : "Goal!", fx: "paper", special: false };
}

export const saveCall = (name: string | undefined) =>
  (name && SAVE_CALLS[name]) || "What a save!";

/** Match event feed when Cristiano Ronaldo scores (Auction / head-to-head sim). */
export const CRISTIANO_RONALDO_SIM_GOALS = [
  "Suiiii, one chance, bang!",
  "Built different.",
] as const;

export function simulationGoalLine(scorerName: string, rnd: () => number, genericPick: () => string): string {
  if (scorerName === "Cristiano Ronaldo") {
    const line = CRISTIANO_RONALDO_SIM_GOALS[Math.floor(rnd() * CRISTIANO_RONALDO_SIM_GOALS.length)]!;
    return `${line} ${scorerName}.`;
  }
  return genericPick();
}
