import { goalCall } from "../goalCalls";
import { shortName } from "./matches";
import { ATTACKS, DEFENCES } from "./tactics";
import type { FullTime } from "./room";
import type { RMatch, Side } from "./types";

/**
 * The butterfly effect: what the world looks like if this side wins. For the side that really
 * won, the cards tell what did happen next. For the other side they are a friendly what-if.
 */
interface Story {
  head: string;
  cards: [who: string, what: string][];
}

export const STORIES: Record<string, [Story, Story]> = {
  "wc26-final": [
    { head: "Spain rule the world again", cards: [
      ["Rodri", "Named the best player of the tournament. He celebrates by passing it sideways."],
      ["Lamine Yamal", "World champion at 19 and the Kopa Trophy winner. He asks what is left to win."],
      ["Harry Kane", "Watches from the sofa, and still ends up with the Ballon d'Or in October."],
      ["Lionel Messi", "His last World Cup dance ends without the trophy. Nobody leaves until he does."],
    ] },
    { head: "Messi does it twice. Football gives up", cards: [
      ["Lionel Messi", "Wins his ninth Ballon d'Or. The GOAT debate is closed for good, by law, in Rosario."],
      ["Lionel Scaloni", "Best manager in the world again. He cries, everybody cries, the interpreter cries."],
      ["Lamine Yamal", "Furious. Walks straight past the cup, deletes three apps and trains at 6 a.m."],
      ["Emiliano Martínez", "Does something with the Golden Glove that cannot be shown before 9 p.m."],
      ["Harry Kane", "Loses the Ballon d'Or by a handful of votes. Of course he does."],
    ] },
  ],
  "wc26-semi": [
    { head: "It's coming home. No, really this time", cards: [
      ["Thomas Tuchel", "A German takes England to a World Cup final. The tea tastes different now."],
      ["Harry Kane", "His Ballon d'Or speech has a second page, and it is about this night."],
      ["Anthony Gordon", "Never pays for a drink in Newcastle again."],
      ["Lionel Messi", "Leaves the World Cup stage in Atlanta. Even the England fans stand up."],
    ] },
    { head: "Argentina turn it round, again", cards: [
      ["Lionel Messi", "One more final at 39. The rest of the world checks its birth certificates."],
      ["Lautaro Martínez", "Off the bench and into the story. He asks for nothing but more minutes."],
      ["England", "Lead, sit back, lose. A nation nods slowly."],
      ["Lionel Scaloni", "Another final, another calm face, another sleepless night."],
    ] },
  ],
  "wc22-final": [
    { head: "Messi completes football", cards: [
      ["Lionel Messi", "Lifts the cup in a black bisht, and the eighth Ballon d'Or follows in 2023."],
      ["Buenos Aires", "Millions pour into the streets. The bus gives up and the team leaves by helicopter."],
      ["Kylian Mbappé", "A hat-trick in a final and still a silver medal."],
      ["Enzo Fernández", "Best young player of the tournament, and a very expensive January transfer."],
    ] },
    { head: "Mbappé steals the last dance", cards: [
      ["Kylian Mbappé", "Two World Cups by 23 and the Ballon d'Or. Pelé's name comes up in every bar."],
      ["Didier Deschamps", "First coach to win two in a row since Vittorio Pozzo in 1938."],
      ["Lionel Messi", "The one trophy still missing. The group chat in Rosario goes quiet for a year."],
      ["Randal Kolo Muani", "That shot goes past Dibu's leg, and a boulevard gets his name."],
    ] },
  ],
  "wc18-final": [
    { head: "The second star for France", cards: [
      ["Kylian Mbappé", "First teenager to score in a final since Pelé. Pelé sends a message."],
      ["Didier Deschamps", "Wins it as captain and as coach, like Zagallo and Beckenbauer."],
      ["N'Golo Kanté", "Too shy to ask for a turn with the trophy. His team-mates sing about it."],
      ["Luka Modrić", "Loses the final, then wins the Golden Ball and the Ballon d'Or."],
    ] },
    { head: "Four million people, one World Cup", cards: [
      ["Luka Modrić", "Ballon d'Or by a landslide. His face goes on the banknotes."],
      ["Zagreb", "The team bus needs a day and a half to reach the main square."],
      ["Mario Mandžukić", "Goal at the right end this time. The own goal becomes a pub quiz question."],
      ["Kylian Mbappé", "Goes home with silver and a grudge. Everyone will hear about it in 2022."],
    ] },
  ],
  "wc14-final": [
    { head: "Götze, and the fourth star", cards: [
      ["Mario Götze", "Told to show the world he is better than Messi. For one volley, he does."],
      ["Germany", "First European side to win a World Cup in the Americas."],
      ["Lionel Messi", "Walks past the trophy to collect a Golden Ball he does not want."],
      ["Bastian Schweinsteiger", "Stitched up, bleeding and world champion."],
    ] },
    { head: "Argentina champions, in Brazil's house", cards: [
      ["Lionel Messi", "World champion at 27 and another Ballon d'Or. Cristiano's year becomes a footnote."],
      ["Gonzalo Higuaín", "Scores the one-on-one. An entire genre of internet jokes is never born."],
      ["Rio de Janeiro", "Copacabana sings in the wrong accent until Thursday."],
      ["Javier Mascherano", "The tackle on Robben and this. Two statues, one plinth."],
      ["Mario Götze", "A lively substitute. That is the whole entry."],
    ] },
  ],
  "wc14-semi": [
    { head: "The Mineirão miracle", cards: [
      ["Brazil", "\"Seven–one\" is just a strange scoreline. Nobody knows why you mention it."],
      ["Neymar", "Hobbles onto the grass in a back brace to dance. The doctors look away."],
      ["Luiz Felipe Scolari", "Another World Cup final. The moustache gets its own stamp."],
      ["Fred", "Booed in June, a bank holiday in July."],
      ["The final", "Brazil against Argentina at the Maracanã. Nobody on the continent sleeps."],
    ] },
    { head: "Seven. One. Still seven–one", cards: [
      ["Miroslav Klose", "Goal number 16 passes Ronaldo as the World Cup's top scorer, in Brazil."],
      ["Toni Kroos", "Two goals in 69 seconds, then a move to Real Madrid."],
      ["Brazil", "\"Gol da Alemanha\" becomes the thing you say when the toast lands butter side down."],
      ["Joachim Löw", "At half-time he asks his players to be kind. Then comes the final."],
    ] },
  ],
  "wc10-final": [
    { head: "The Dutch win one. At last", cards: [
      ["Wesley Sneijder", "Treble and World Cup in one year. The Ballon d'Or is his, no recount needed."],
      ["Arjen Robben", "It goes over Casillas's toe. He cuts inside at every wedding for ten years."],
      ["Nigel de Jong", "The kung-fu kick is filed under strong but fair."],
      ["Johan Cruyff", "Complains about the style of play while smiling."],
      ["Spain", "Still the team that passes beautifully and goes home early."],
    ] },
    { head: "Iniesta de mi vida", cards: [
      ["Andrés Iniesta", "Shows the vest for his friend Dani Jarque. Clapped in every ground in Spain."],
      ["Iker Casillas", "One toe, one trophy, one saint."],
      ["Paul the Octopus", "Eight correct picks out of eight. Retires undefeated."],
      ["Spain", "First world title, right between two Euros."],
    ] },
  ],
  "wc06-final": [
    { head: "Il cielo è azzurro sopra Berlino", cards: [
      ["Fabio Cannavaro", "Lifts the cup on his 100th cap and wins the Ballon d'Or as a defender."],
      ["Fabio Grosso", "Won the penalty against Australia, beat Germany, scored the last kick."],
      ["Zinedine Zidane", "Golden Ball winner, walking past the cup without looking at it."],
      ["Marco Materazzi", "A goal, a red card for someone else, and a statue of it."],
    ] },
    { head: "Zidane goes out on top", cards: [
      ["Zinedine Zidane", "Retires with a second World Cup and another Ballon d'Or. The headbutt never happens."],
      ["Marco Materazzi", "Remembered for a very good header. His chest is fine."],
      ["Raymond Domenech", "The nation apologises to him. He says the stars had told him so."],
      ["Thierry Henry", "World champion as the main man. Barcelona ring a year early."],
    ] },
  ],
  "wc06-semi": [
    { head: "The summer fairy tale gets a final chapter", cards: [
      ["Jürgen Klinsmann", "Cannot leave now. A certain Joachim Löw stays the assistant for years."],
      ["Michael Ballack", "Finally has a World Cup final he is allowed to play in."],
      ["Germany", "The flags stay on the cars until Christmas."],
      ["Fabio Cannavaro", "A great tournament, but the Ballon d'Or goes to somebody else."],
    ] },
    { head: "Grosso! Del Piero! Goodbye, Dortmund", cards: [
      ["Fabio Grosso", "Runs off shaking his head because he cannot believe it either."],
      ["Alessandro Del Piero", "Sprints eighty metres in the 121st minute to finish it."],
      ["Andrea Pirlo", "The no-look pass that opened the door to Berlin."],
      ["Germany", "Third place, a party anyway, and Löw takes over."],
    ] },
  ],
  "wc02-final": [
    { head: "Kahn holds on to it", cards: [
      ["Oliver Kahn", "Golden Ball, World Cup and Ballon d'Or. Bananas are renamed in his honour."],
      ["Rudi Völler", "Champion as a player and as a manager. There really is only one."],
      ["Michael Ballack", "Suspended, in a suit, with a winner's medal."],
      ["Ronaldo Nazário", "The haircut is now considered a mistake."],
    ] },
    { head: "Penta! Brazil make it five", cards: [
      ["Ronaldo Nazário", "Eight goals after two years of injuries. Every school bans the haircut."],
      ["Cafu", "Third final in a row, standing on the plinth with Jardim Irene on his shirt."],
      ["Oliver Kahn", "Sits against the post. Still the best player of the tournament."],
      ["Ronaldo's Ballon d'Or", "His second, five years after the first."],
    ] },
  ],
  "euro24-final": [
    { head: "Four Euros for Spain", cards: [
      ["Rodri", "Player of the tournament, then the Ballon d'Or in October, on crutches."],
      ["Lamine Yamal", "Turned 17 the day before. His present is an assist in the final."],
      ["Nico Williams", "Scores, dances, and every big club looks up his release clause."],
      ["England", "Second final in a row, second silver in a row."],
    ] },
    { head: "Sixty years of hurt never happened", cards: [
      ["Jude Bellingham", "Overhead kick, Champions League and Euros. The Ballon d'Or follows."],
      ["Harry Kane", "Has a trophy. Sleeps next to it."],
      ["Gareth Southgate", "The waistcoat goes to the British Museum."],
      ["Lamine Yamal", "Seventeen and livid. Does his homework in silence."],
    ] },
  ],
  "euro20-final": [
    { head: "It's coming Rome", cards: [
      ["Gianluigi Donnarumma", "Saves the last kick, doesn't celebrate, then remembers he has won it."],
      ["Giorgio Chiellini", "Grabs a collar and becomes a poster."],
      ["Jorginho", "Champions League and Euro in one summer, third in the Ballon d'Or."],
      ["Italy", "Champions of Europe, and somehow not at the next World Cup."],
    ] },
    { head: "Wembley sings until Wednesday", cards: [
      ["Bukayo Saka", "Scores the winning penalty at 19. North London names a school after him."],
      ["Harry Kane", "First trophy, at home, as captain."],
      ["Luke Shaw", "The two-minute goal gets its own bank holiday."],
      ["Leonardo Bonucci", "Told to eat more pasta by sixty million people."],
    ] },
  ],
  "euro16-final": [
    { head: "Eder. Yes, Eder", cards: [
      ["Cristiano Ronaldo", "Cries, limps, coaches from the touchline, and wins the Ballon d'Or."],
      ["Eder", "Could not get a game at Swansea. Wins a European Championship."],
      ["Pepe", "Man of the match, and politely says so with his face."],
      ["The moth", "Landed on Ronaldo's brow. Retired from international football."],
    ] },
    { head: "Allez! France win it at home", cards: [
      ["Antoine Griezmann", "Six goals, Euro winner, Ballon d'Or. The hotline dance is taught in schools."],
      ["Moussa Sissoko", "The best game of his life, now with a medal. His price doubles overnight."],
      ["Cristiano Ronaldo", "Leaves on a stretcher and does not come back out to coach."],
      ["Dimitri Payet", "A nation forgives the tackle, then puts it on a mural."],
    ] },
  ],
  "euro12-final": [
    { head: "Euro, World Cup, Euro", cards: [
      ["Andrés Iniesta", "Player of the tournament without scoring a goal."],
      ["Spain", "First side to win three major tournaments in a row."],
      ["Fernando Torres", "Comes on late, scores, and takes the Golden Boot."],
      ["Strikers", "Officially optional."],
    ] },
    { head: "Pirlo stops the carousel", cards: [
      ["Andrea Pirlo", "Ballon d'Or for a man who never seems to run."],
      ["Mario Balotelli", "Lifts the shirt again: \"Why always me?\" This time he has the answer."],
      ["Spain", "The world decides that false nines were a phase."],
      ["Gianluigi Buffon", "World and European champion. Still sings the loudest."],
    ] },
  ],
  "euro12-semi": [
    { head: "Germany finally beat Italy", cards: [
      ["Mesut Özil", "Runs the final too. The Ballon d'Or list gets a German number ten."],
      ["Joachim Löw", "The curse is over, two years early. Brazil 2014 is a title defence."],
      ["Mario Balotelli", "Keeps his shirt on. No statue."],
      ["Marco Reus", "Starts the final and stays healthy. We can dream."],
    ] },
    { head: "Super Mario, statue mode", cards: [
      ["Mario Balotelli", "Two goals, no shirt, one pose, a million memes. Dedicates it to his mum."],
      ["Andrea Pirlo", "Plays the second half with a cigar's worth of time on the ball."],
      ["Joachim Löw", "Changes the plan for Pirlo. It does not help."],
      ["Italy", "Into the final, where Spain are waiting."],
    ] },
  ],
  "euro08-final": [
    { head: "Ballack gets his medal", cards: [
      ["Michael Ballack", "No more runner-up jokes. He wears the medal on beach holidays."],
      ["Philipp Lahm", "Gets to the ball before Torres. History takes the other door."],
      ["Spain", "Forty-four years become forty-six, and tiki-taka is called a nice idea."],
      ["Joachim Löw", "Champion at the first attempt. The scarf sells out."],
    ] },
    { head: "The golden age begins", cards: [
      ["Fernando Torres", "One run, one dink, third in the Ballon d'Or."],
      ["Xavi", "Player of the tournament. Everyone wants small midfielders now."],
      ["Luis Aragonés", "Built it, won it, left it to the next man."],
      ["Spain", "World champions two years later, European champions again in four."],
    ] },
  ],
  "euro04-final": [
    { head: "The golden generation has gold", cards: [
      ["Luís Figo", "Retires happy, lifting the cup in the ground where he was once a rival."],
      ["Cristiano Ronaldo", "Nineteen, champion, no tears. Buys his mum a house."],
      ["Deco", "Champions League and Euro in one year. The Ballon d'Or is his."],
      ["Greece", "\"Remember when we nearly…\" starts every summer dinner."],
    ] },
    { head: "Greece. Champions of Europe. Greece", cards: [
      ["Otto Rehhagel", "\"King Otto\" is made an honorary Athenian."],
      ["Angelos Charisteas", "One header, free coffee for life."],
      ["Theodoros Zagorakis", "Player of the tournament and later a politician."],
      ["The bookmakers", "Paid out at 150 to 1 and stopped answering the phone."],
    ] },
  ],
  "euro00-final": [
    { head: "World and European champions", cards: [
      ["David Trezeguet", "A golden goal against Italy, weeks before moving to Juventus. Awkward first day."],
      ["Zinedine Zidane", "Player of the tournament. Everyone agrees, even in Rome."],
      ["Sylvain Wiltord", "Seconds from the end, under Toldo's arm. Italian bench: champagne back in the box."],
      ["Dino Zoff", "Resigns days later after criticism from Silvio Berlusconi."],
    ] },
    { head: "Thirty seconds later, Italy are champions", cards: [
      ["Dino Zoff", "Wins it as a player and as a coach. Nobody dares to criticise him."],
      ["Francesco Totti", "Man of the match, and Rome closes for a week."],
      ["Marco Delvecchio", "Scores the winner in a final. His pasta sauce outsells the captain's."],
      ["Francesco Toldo", "Saves everything for a fortnight. Buffon has to wait for his turn."],
    ] },
  ],
  "copa24-final": [
    { head: "Sixteen for Argentina", cards: [
      ["Lautaro Martínez", "Five goals, the Golden Boot, and a hug from Messi on the bench."],
      ["Ángel Di María", "Bows out with a trophy, as he always said he would."],
      ["Lionel Messi", "One huge ankle, one more cup."],
      ["James Rodríguez", "Player of the tournament with the wrong medal."],
    ] },
    { head: "Colombia stop for a week", cards: [
      ["James Rodríguez", "Six assists and the cup. Bogotá runs out of yellow paint."],
      ["Néstor Lorenzo", "An Argentine beats Argentina. Family lunch is postponed."],
      ["Luis Díaz", "His father dances on national television again."],
      ["Ángel Di María", "Announces that he is not retiring after all."],
    ] },
  ],
  "copa21-final": [
    { head: "Messi finally has one with Argentina", cards: [
      ["Lionel Messi", "Falls to his knees at the whistle. The seventh Ballon d'Or follows."],
      ["Ángel Di María", "One lob ends twenty-eight years. He will do it again in finals."],
      ["Neymar", "Cries, then sits on the stairs laughing with Messi."],
      ["Lionel Scaloni", "The caretaker nobody wanted is now untouchable."],
    ] },
    { head: "Neymar's night at the Maracanã", cards: [
      ["Neymar", "First Copa América, and a serious Ballon d'Or campaign with dancing."],
      ["Lionel Messi", "Another lost final. A second retirement letter sits in the drafts."],
      ["Tite", "Two Copas in a row. Gives an eleven-minute answer about balance."],
      ["Lionel Scaloni", "Thanked for his service. Argentina look for a famous name."],
    ] },
  ],
  "copa16-final": [
    { head: "No penalty over the bar", cards: [
      ["Lionel Messi", "Never retires, not even for six weeks. Wins the Ballon d'Or that year."],
      ["Gonzalo Higuaín", "Third final, first goal. The curse gets on a plane."],
      ["Gerardo Martino", "Stays on, and the statue debate begins in Rosario."],
      ["Chile", "A brilliant generation with one Copa and many tattoos."],
    ] },
    { head: "Chile do it again", cards: [
      ["Lionel Messi", "\"The national team is over for me.\" He is back by September."],
      ["Alexis Sánchez", "Player of the tournament with an ankle like a melon."],
      ["Claudio Bravo", "Best goalkeeper, second Copa in two summers."],
      ["Chile", "Two titles in a year, then no World Cup in 2018."],
    ] },
  ],
  "copa07-final": [
    { head: "The B team wins the A prize", cards: [
      ["Robinho", "Top scorer and player of the tournament."],
      ["Júlio Baptista", "The Beast scores inside four minutes."],
      ["Dunga", "Leaves the stars at home and wins it anyway. Unbearable at dinners."],
      ["Argentina", "The best squad, the second-best medal."],
    ] },
    { head: "Riquelme's Copa", cards: [
      ["Juan Román Riquelme", "The last great number ten has his trophy. Boca open a museum wing."],
      ["Lionel Messi", "Champion with Argentina at 20. The next fourteen years are much calmer."],
      ["Alfio Basile", "Celebrates with a voice made of gravel."],
      ["Dunga", "Kaká and Ronaldinho are asked back rather quickly."],
    ] },
  ],
  "ucl26-final": [
    { head: "Paris go back to back", cards: [
      ["Vitinha", "Player of the final. Still nobody has taken the ball off him."],
      ["Luis Enrique", "Two in a row with Paris, and a bike ride the next morning."],
      ["Ousmane Dembélé", "Ice cold from the spot when Paris needed it."],
      ["Gabriel Magalhães", "A giant all night, undone by one kick. Arsenal sing his name louder."],
    ] },
    { head: "Arsenal are champions of Europe", cards: [
      ["Mikel Arteta", "The process is over. The process was correct."],
      ["Bukayo Saka", "Lifts the club's first European Cup. Islington stays up for three days."],
      ["Gabriel Magalhães", "Buries the last penalty and headbutts a corner flag."],
      ["Arsène Wenger", "Seen smiling in the stand, struggling with the zip of his coat."],
      ["Ousmane Dembélé", "Paris lose the cup, and he loses his smile for about an hour."],
    ] },
  ],
  "ucl25-semi": [
    { head: "The craziest night at San Siro", cards: [
      ["Francesco Acerbi", "A 37-year-old centre-back scores like a striker in the 93rd minute."],
      ["Davide Frattesi", "Climbs the fence, screams, almost faints."],
      ["Yann Sommer", "Stops Yamal with a hand he did not know he had."],
      ["Inter", "Reach the final in Munich, where Paris score five."],
    ] },
    { head: "Barcelona hold on for once", cards: [
      ["Lamine Yamal", "On to Munich, and a Ballon d'Or at 18. Records apologise to him."],
      ["Hansi Flick", "The high line works. Defenders everywhere feel ill."],
      ["Raphinha", "The 87th-minute winner becomes a ringtone."],
      ["Francesco Acerbi", "Stays in his own half, as a sensible defender should."],
    ] },
  ],
  "ucl22-semi": [
    { head: "Ninety seconds of Rodrygo", cards: [
      ["Rodrygo", "Two goals between the 90th and 91st minutes. The Bernabéu loses its roof early."],
      ["Karim Benzema", "The penalty, the final, the Ballon d'Or."],
      ["Real Madrid", "Win number fourteen in Paris. Nobody can explain how."],
      ["Pep Guardiola", "Stares at the grass. The grass stares back."],
    ] },
    { head: "City see it out", cards: [
      ["Pep Guardiola", "Nobody says he overthinks it any more. He overthinks that."],
      ["Kevin De Bruyne", "The Champions League and the Ballon d'Or, a year ahead of schedule."],
      ["Jack Grealish", "The parade starts early and ends in July."],
      ["Rodrygo", "Remembered for two very good headers in stoppage time that hit the bar."],
    ] },
  ],
  "ucl22-final": [
    { head: "Number seven, and three cups in one year", cards: [
      ["Mohamed Salah", "The score with Madrid is settled. Smiles for the first time since Kyiv."],
      ["Sadio Mané", "Africa Cup of Nations and Champions League. The Ballon d'Or goes to Senegal."],
      ["Jürgen Klopp", "Books the hotel for next year, as he promised, and the year after."],
      ["Thibaut Courtois", "Nine saves were not quite enough. Still wants his respect."],
    ] },
    { head: "Fourteen. Obviously", cards: [
      ["Thibaut Courtois", "Nine saves and a speech about respect."],
      ["Vinícius Júnior", "One touch at the far post, one Champions League."],
      ["Carlo Ancelotti", "First coach to win it four times. One eyebrow moves."],
      ["Karim Benzema", "Captain of Europe and Ballon d'Or winner."],
    ] },
  ],
  "ucl19-anfield": [
    { head: "Corner taken quickly… Origi!", cards: [
      ["Divock Origi", "Statue talks start at the final whistle."],
      ["Trent Alexander-Arnold", "The cheekiest corner in history, at 20."],
      ["Liverpool", "Win the final in Madrid. Number six."],
      ["Ernesto Valverde", "Wins the league and is gone by January."],
    ] },
    { head: "Barcelona survive Anfield", cards: [
      ["Lionel Messi", "Keeps his promise about \"that beautiful cup\". Number five."],
      ["Ernesto Valverde", "Keeps his job. The next three years in Barcelona are very different."],
      ["Philippe Coutinho", "Celebrates at Anfield in the wrong colours. Not invited back."],
      ["Jürgen Klopp", "A glorious failure, he says, with a hug for each of you."],
    ] },
  ],
  "ucl19-amsterdam": [
    { head: "The kids from Ajax go to the final", cards: [
      ["Matthijs de Ligt", "Nineteen years old and captain in a Champions League final."],
      ["Ajax", "The team stays together one more year. One more year!"],
      ["Johan Cruyff", "The stadium with his name does not stop shaking."],
      ["Lucas Moura", "Two goals and a very quiet flight home."],
    ] },
    { head: "Lucas Moura, 96th minute", cards: [
      ["Lucas Moura", "A hat-trick with his left foot. He listens to the commentary and cries."],
      ["Mauricio Pochettino", "On his knees in tears. The final, then the sack in November."],
      ["Ajax", "Players drop to the grass, and within a year half of them are sold."],
      ["Tottenham", "First Champions League final in the club's history."],
    ] },
  ],
  "ucl18-final": [
    { head: "Three in a row for Real", cards: [
      ["Gareth Bale", "The overhead kick, then hints that he might leave. Golf follows."],
      ["Zinedine Zidane", "Wins three in a row and resigns five days later."],
      ["Cristiano Ronaldo", "Fifth Champions League, and Juventus by July."],
      ["Luka Modrić", "This, a World Cup final and the Ballon d'Or in one summer."],
    ] },
    { head: "Karius, hero of Kyiv", cards: [
      ["Loris Karius", "Clean gloves, big saves, a mural on Anfield Road. Alisson stays in Rome."],
      ["Mohamed Salah", "The Ballon d'Or goes to Egypt. The pyramids are lit red."],
      ["Jürgen Klopp", "Stops losing finals a year early."],
      ["Sergio Ramos", "Needs a holiday far away from Cairo."],
    ] },
  ],
  "ucl17-final": [
    { head: "Buffon has the one with big ears", cards: [
      ["Gianluigi Buffon", "Champions League at 39, and the Ballon d'Or by popular demand."],
      ["Mario Mandžukić", "Best goal in a final ever scored by a winner."],
      ["Juventus", "The treble, and an end to the final jokes."],
      ["Cristiano Ronaldo", "Four Ballons d'Or. He is counting, and so is Messi."],
    ] },
    { head: "Real keep the cup", cards: [
      ["Cristiano Ronaldo", "Two goals, and his fifth Ballon d'Or in December."],
      ["Real Madrid", "First club to defend the Champions League title."],
      ["Casemiro", "Hits one from 30 yards, off a boot and in."],
      ["Gianluigi Buffon", "Third final, third defeat. The whole world hugs him."],
    ] },
  ],
  "ucl15-final": [
    { head: "The old lady dances in Berlin", cards: [
      ["Andrea Pirlo", "Leaves for New York with a glass of wine and the cup. No tears."],
      ["Gianluigi Buffon", "Wins it in the stadium where he won the World Cup."],
      ["Carlos Tévez", "Goes home to Boca as a double champion."],
      ["Lionel Messi", "Best dribble of the year, second-best medal."],
    ] },
    { head: "MSN complete the set", cards: [
      ["Lionel Messi", "The fifth Ballon d'Or, almost unanimous."],
      ["Barcelona", "First club to win the treble twice."],
      ["Xavi", "Lifts the cup in his last match for the club."],
      ["Neymar, Suárez and Messi", "122 goals and still having lunch together."],
    ] },
  ],
  "ucl14-final": [
    { head: "La Décima, thanks to 92:48", cards: [
      ["Sergio Ramos", "Tattoos the minute on his hand."],
      ["Cristiano Ronaldo", "Seventeen goals in one Champions League, shirt off, Ballon d'Or."],
      ["Carlo Ancelotti", "Interrupted by singing players in the press room."],
      ["Diego Simeone", "Two minutes from everything."],
    ] },
    { head: "Atlético: league and Europe", cards: [
      ["Diego Simeone", "La Liga and the Champions League in a week. Seen running to Neptune."],
      ["Diego Godín", "Headers win the league and the cup. Uruguay adds a holiday."],
      ["Real Madrid", "Still nine. The word \"Décima\" is not used at dinner."],
      ["Sergio Ramos", "Jumps a second too late. The hand stays free of ink."],
    ] },
  ],
  "ucl13-final": [
    { head: "Klopp's kids conquer Wembley", cards: [
      ["Jürgen Klopp", "Laughs so hard that his glasses break again. Stays in Dortmund for ever."],
      ["Marco Reus", "Has the trophy his career deserved."],
      ["Robert Lewandowski", "Four against Real, one more here, and the Ballon d'Or list is short."],
      ["Arjen Robben", "Third lost final. The bald eagle orders a very large drink."],
    ] },
    { head: "Robben, at last", cards: [
      ["Arjen Robben", "One year after the missed penalty, the 89th-minute winner."],
      ["Jupp Heynckes", "The first German treble, and then into retirement. For a while."],
      ["Franck Ribéry", "Best player in Europe, third in the Ballon d'Or. Still not over it."],
      ["Jürgen Klopp", "Compared Bayern to a bazooka and Dortmund to a bow and arrow. The bazooka won, just."],
    ] },
  ],
  "ucl12-final": [
    { head: "Bayern win it in their living room", cards: [
      ["Bastian Schweinsteiger", "His penalty goes in off the post. Munich shuts for a week."],
      ["Arjen Robben", "Scores from the spot and is never whistled at again."],
      ["Tottenham", "Keep their Champions League place after all, and send flowers."],
      ["Bayern", "No broken hearts, so perhaps no treble the year after."],
    ] },
    { head: "Drogba writes the ending", cards: [
      ["Didier Drogba", "The 88th-minute header and the last penalty, then goodbye."],
      ["Petr Čech", "Dives the right way for every single Bayern penalty."],
      ["John Terry", "Suspended, and still changes into full kit for the photo."],
      ["Tottenham", "Finish fourth and lose their Champions League place to Chelsea."],
    ] },
  ],
  "ucl11-final": [
    { head: "The best team anyone had seen", cards: [
      ["Eric Abidal", "Two months after a tumour operation, he is handed the cup to lift first."],
      ["Lionel Messi", "Third Ballon d'Or in a row on its way."],
      ["Sir Alex Ferguson", "Says nobody has ever given his team a hiding like it."],
      ["Pep Guardiola", "Two Champions Leagues in three seasons, and still has hair-loss worries."],
    ] },
    { head: "Fergie beats the carousel", cards: [
      ["Sir Alex Ferguson", "A third European Cup. The hairdryer is retired with honours."],
      ["Wayne Rooney", "Ends the year on the Ballon d'Or podium. Messi asks for his shirt."],
      ["Edwin van der Sar", "Finishes his career with a clean pair of gloves and a medal."],
      ["Tiki-taka", "Described by one pundit as \"a lot of sideways\"."],
    ] },
  ],
  "ucl10-semi": [
    { head: "Mourinho's masterpiece", cards: [
      ["Diego Milito", "Scores here, and then twice in the final."],
      ["José Mourinho", "Treble, tears in the car park with Materazzi, then Real Madrid."],
      ["Wesley Sneijder", "The best year of any midfielder without a Ballon d'Or."],
      ["The volcano", "Barcelona came by coach. Iceland has never apologised."],
    ] },
    { head: "Barcelona reach the final at the Bernabéu", cards: [
      ["Pep Guardiola", "A Champions League final in Real Madrid's own ground. Imagine the banner."],
      ["Zlatan Ibrahimović", "Stays in Barcelona. The Ferrari does not need to leave the garage."],
      ["José Mourinho", "The special one is a very good one."],
      ["The coach driver", "985 kilometres and a winner's medal."],
    ] },
  ],
  "ucl08-final": [
    { head: "Moscow, in the rain", cards: [
      ["Cristiano Ronaldo", "Misses his penalty, wins the cup and his first Ballon d'Or."],
      ["Ryan Giggs", "Breaks Bobby Charlton's appearance record and scores in the shoot-out."],
      ["John Terry", "One slip. It still visits him at night."],
      ["Avram Grant", "One kick from the title, and out of a job three days later."],
    ] },
    { head: "Terry doesn't slip", cards: [
      ["John Terry", "Captain, leader, legend, and very good boots."],
      ["Avram Grant", "The quiet man stays. The press is forced to be nice."],
      ["Didier Drogba", "Not sent off, not sold, not done."],
      ["Cristiano Ronaldo", "A brilliant season, but Messi sneaks his first Ballon d'Or."],
    ] },
  ],
  "ucl06-final": [
    { head: "Larsson changes everything", cards: [
      ["Henrik Larsson", "Two assists in his last match for the club."],
      ["Juliano Belletti", "One goal for Barcelona in his life. This one."],
      ["Thierry Henry", "\"I didn't see Ronaldinho, I saw Larsson.\" He signs a year later."],
      ["Ronaldinho", "Everything he touches smiles."],
    ] },
    { head: "Arsenal, kings of Europe", cards: [
      ["Thierry Henry", "The Ballon d'Or he always deserved. He never leaves London."],
      ["Arsène Wenger", "Invincible at home, champion abroad. The new stadium takes his name."],
      ["Sol Campbell", "The header that beats Barcelona is on the wall of every pub in N7."],
      ["Jens Lehmann", "Eleven men on the pitch, and he is one of them."],
    ] },
  ],
  "ucl05-final": [
    { head: "Milan finish the job", cards: [
      ["Paolo Maldini", "Goal in the first minute, cup in the last. Fifth European title."],
      ["Kaká", "The Ballon d'Or comes two years early."],
      ["Andriy Shevchenko", "Never sees Dudek's knees in his dreams."],
      ["Steven Gerrard", "The move to Chelsea happens. Liverpool cannot say his name for a decade."],
    ] },
    { head: "The miracle of Istanbul", cards: [
      ["Steven Gerrard", "Stays. Of course he stays."],
      ["Jerzy Dudek", "Wobbly legs, one impossible double save, eternal life."],
      ["Liverpool", "Finish fifth at home, so UEFA changes the rules to let the champions back in."],
      ["AC Milan", "Get their revenge in Athens two years later."],
    ] },
  ],
};

export interface Ending {
  /** True when the side that really won has won again. */
  asItWas: boolean;
  head: string;
  cards: { who: string; what: string }[];
  /** From this replay, not from history. */
  tonight: { who: string; what: string }[];
}

/** Everything that changed, starting with what these two players just did. */
export function ending(match: RMatch, r: FullTime): Ending {
  const story = STORIES[match.id]![r.winner];
  const loser = (1 - r.winner) as Side;
  const name = (side: Side, id: number) => match.teams[side].squad[id]!.name;
  const tonight: Ending["tonight"] = [];
  const add = (who: string, what: string) => tonight.push({ who, what });

  const all = ([0, 1] as const).flatMap((side) => r.lines[side].map((l) => ({ ...l, side, name: name(side, l.id) })));
  const hat = all.find((l) => l.goals >= 3);
  const brace = all.find((l) => l.goals === 2 && l.side === r.winner);
  const sub = all.find((l) => l.on && l.goals > 0 && l.side === r.winner);
  const keeper = all.filter((l) => l.saves >= 4).sort((a, b) => b.saves - a.saves)[0];
  const red = all.find((l) => l.red);
  if (hat) add(hat.name, `${hat.goals} goals in this one. ${goalCall(hat.name).special ? goalCall(hat.name).title : "He takes the ball home"} and it goes in a glass case.`);
  else if (brace) add(brace.name, "Two goals on this night. His agent has three missed calls already.");
  if (sub && !tonight.some((c) => c.who === sub.name)) add(sub.name, `On after ${sub.on} minutes, and on the scoresheet. ${match.teams[r.winner].boss} calls it a plan.`);
  if (keeper && !tonight.some((c) => c.who === keeper.name) && tonight.length < 3) add(keeper.name, `${keeper.saves} saves. ${keeper.side === r.winner ? "His gloves are now museum property." : "He did everything but win."}`);
  if (r.pens && tonight.length < 3) add("Penalties", `${Math.max(...r.pens)}–${Math.min(...r.pens)} from the spot. ${shortName(match.teams[loser])} practise nothing else for a year.`);
  if (red && !tonight.some((c) => c.who === red.name) && tonight.length < 3) add(red.name, `Sent off after ${red.off} minutes. Turns off his phone.`);
  if (!tonight.length) {
    const t = r.finish[r.winner];
    add(match.teams[r.winner].boss, `${ATTACKS[t.attack].label} with a ${DEFENCES[t.defence].label.toLowerCase()}: coaching courses now teach this match.`);
  }
  return {
    asItWas: r.winner === match.winner,
    head: story.head,
    cards: story.cards.map(([who, what]) => ({ who, what })),
    tonight,
  };
}
