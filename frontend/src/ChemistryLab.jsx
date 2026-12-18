
import { useMemo, useState } from "react";
import "./ChemistryLab.css";

const ELEMENTS = [
  ["H", "Hydrogen", 1, "Nonmetal"], ["He", "Helium", 2, "Noble gas"],
  ["Li", "Lithium", 3, "Alkali metal"], ["Be", "Beryllium", 4, "Alkaline earth"],
  ["B", "Boron", 5, "Metalloid"], ["C", "Carbon", 6, "Nonmetal"],
  ["N", "Nitrogen", 7, "Nonmetal"], ["O", "Oxygen", 8, "Nonmetal"],
  ["F", "Fluorine", 9, "Halogen"], ["Ne", "Neon", 10, "Noble gas"],
  ["Na", "Sodium", 11, "Alkali metal"], ["Mg", "Magnesium", 12, "Alkaline earth"],
  ["Al", "Aluminium", 13, "Post-transition metal"], ["Si", "Silicon", 14, "Metalloid"],
  ["P", "Phosphorus", 15, "Nonmetal"], ["S", "Sulfur", 16, "Nonmetal"],
  ["Cl", "Chlorine", 17, "Halogen"], ["Ar", "Argon", 18, "Noble gas"],
  ["K", "Potassium", 19, "Alkali metal"], ["Ca", "Calcium", 20, "Alkaline earth"],
  ["Sc", "Scandium", 21, "Transition metal"], ["Ti", "Titanium", 22, "Transition metal"],
  ["V", "Vanadium", 23, "Transition metal"], ["Cr", "Chromium", 24, "Transition metal"],
  ["Mn", "Manganese", 25, "Transition metal"], ["Fe", "Iron", 26, "Transition metal"],
  ["Co", "Cobalt", 27, "Transition metal"], ["Ni", "Nickel", 28, "Transition metal"],
  ["Cu", "Copper", 29, "Transition metal"], ["Zn", "Zinc", 30, "Transition metal"],
  ["Ga", "Gallium", 31, "Post-transition metal"], ["Ge", "Germanium", 32, "Metalloid"],
  ["As", "Arsenic", 33, "Metalloid"], ["Se", "Selenium", 34, "Nonmetal"],
  ["Br", "Bromine", 35, "Halogen"], ["Kr", "Krypton", 36, "Noble gas"],
  ["Rb", "Rubidium", 37, "Alkali metal"], ["Sr", "Strontium", 38, "Alkaline earth"],
  ["Y", "Yttrium", 39, "Transition metal"], ["Zr", "Zirconium", 40, "Transition metal"],
  ["Nb", "Niobium", 41, "Transition metal"], ["Mo", "Molybdenum", 42, "Transition metal"],
  ["Tc", "Technetium", 43, "Transition metal"], ["Ru", "Ruthenium", 44, "Transition metal"],
  ["Rh", "Rhodium", 45, "Transition metal"], ["Pd", "Palladium", 46, "Transition metal"],
  ["Ag", "Silver", 47, "Transition metal"], ["Cd", "Cadmium", 48, "Transition metal"],
  ["In", "Indium", 49, "Post-transition metal"], ["Sn", "Tin", 50, "Post-transition metal"],
  ["Sb", "Antimony", 51, "Metalloid"], ["Te", "Tellurium", 52, "Metalloid"],
  ["I", "Iodine", 53, "Halogen"], ["Xe", "Xenon", 54, "Noble gas"],
  ["Cs", "Caesium", 55, "Alkali metal"], ["Ba", "Barium", 56, "Alkaline earth"],
  ["La", "Lanthanum", 57, "Lanthanide"], ["Ce", "Cerium", 58, "Lanthanide"],
  ["Pr", "Praseodymium", 59, "Lanthanide"], ["Nd", "Neodymium", 60, "Lanthanide"],
  ["Pm", "Promethium", 61, "Lanthanide"], ["Sm", "Samarium", 62, "Lanthanide"],
  ["Eu", "Europium", 63, "Lanthanide"], ["Gd", "Gadolinium", 64, "Lanthanide"],
  ["Tb", "Terbium", 65, "Lanthanide"], ["Dy", "Dysprosium", 66, "Lanthanide"],
  ["Ho", "Holmium", 67, "Lanthanide"], ["Er", "Erbium", 68, "Lanthanide"],
  ["Tm", "Thulium", 69, "Lanthanide"], ["Yb", "Ytterbium", 70, "Lanthanide"],
  ["Lu", "Lutetium", 71, "Lanthanide"], ["Hf", "Hafnium", 72, "Transition metal"],
  ["Ta", "Tantalum", 73, "Transition metal"], ["W", "Tungsten", 74, "Transition metal"],
  ["Re", "Rhenium", 75, "Transition metal"], ["Os", "Osmium", 76, "Transition metal"],
  ["Ir", "Iridium", 77, "Transition metal"], ["Pt", "Platinum", 78, "Transition metal"],
  ["Au", "Gold", 79, "Transition metal"], ["Hg", "Mercury", 80, "Transition metal"],
  ["Tl", "Thallium", 81, "Post-transition metal"], ["Pb", "Lead", 82, "Post-transition metal"],
  ["Bi", "Bismuth", 83, "Post-transition metal"], ["Po", "Polonium", 84, "Post-transition metal"],
  ["At", "Astatine", 85, "Halogen"], ["Rn", "Radon", 86, "Noble gas"],
  ["Fr", "Francium", 87, "Alkali metal"], ["Ra", "Radium", 88, "Alkaline earth"],
  ["Ac", "Actinium", 89, "Actinide"], ["Th", "Thorium", 90, "Actinide"],
  ["Pa", "Protactinium", 91, "Actinide"], ["U", "Uranium", 92, "Actinide"],
  ["Np", "Neptunium", 93, "Actinide"], ["Pu", "Plutonium", 94, "Actinide"],
  ["Am", "Americium", 95, "Actinide"], ["Cm", "Curium", 96, "Actinide"],
  ["Bk", "Berkelium", 97, "Actinide"], ["Cf", "Californium", 98, "Actinide"],
  ["Es", "Einsteinium", 99, "Actinide"], ["Fm", "Fermium", 100, "Actinide"],
  ["Md", "Mendelevium", 101, "Actinide"], ["No", "Nobelium", 102, "Actinide"],
  ["Lr", "Lawrencium", 103, "Actinide"], ["Rf", "Rutherfordium", 104, "Transition metal"],
  ["Db", "Dubnium", 105, "Transition metal"], ["Sg", "Seaborgium", 106, "Transition metal"],
  ["Bh", "Bohrium", 107, "Transition metal"], ["Hs", "Hassium", 108, "Transition metal"],
  ["Mt", "Meitnerium", 109, "Transition metal"], ["Ds", "Darmstadtium", 110, "Transition metal"],
  ["Rg", "Roentgenium", 111, "Transition metal"], ["Cn", "Copernicium", 112, "Transition metal"],
  ["Nh", "Nihonium", 113, "Post-transition metal"], ["Fl", "Flerovium", 114, "Post-transition metal"],
  ["Mc", "Moscovium", 115, "Post-transition metal"], ["Lv", "Livermorium", 116, "Post-transition metal"],
  ["Ts", "Tennessine", 117, "Halogen"], ["Og", "Oganesson", 118, "Noble gas"],
].map(([symbol, name, number, category]) => ({ symbol, name, number, category }));

const MOLECULE_LEVELS = [
  { name: "Water", formula: "H₂O", atoms: ["H", "H", "O"], hint: "A bent, polar molecule that is an excellent solvent." },
  { name: "Carbon dioxide", formula: "CO₂", atoms: ["C", "O", "O"], hint: "A linear molecule released during complete combustion." },
  { name: "Ammonia", formula: "NH₃", atoms: ["N", "H", "H", "H"], hint: "A trigonal pyramidal molecule used in many household cleaning products." },
  { name: "Methane", formula: "CH₄", atoms: ["C", "H", "H", "H", "H"], hint: "A simple fuel molecule with a tetrahedral arrangement." },
  { name: "Oxygen gas", formula: "O₂", atoms: ["O", "O"], hint: "The diatomic gas required for aerobic respiration." },
  { name: "Nitrogen gas", formula: "N₂", atoms: ["N", "N"], hint: "The most abundant gas in Earth's atmosphere; its atoms share a triple bond." },
  { name: "Hydrogen chloride", formula: "HCl", atoms: ["H", "Cl"], hint: "A diatomic compound that forms an acidic solution in water." },
  { name: "Sulfur dioxide", formula: "SO₂", atoms: ["S", "O", "O"], hint: "A pungent gas produced in some combustion processes." },
];

const REACTION_LEVELS = [
  { question: "Balance: H₂ + O₂ → H₂O", equation: "2H₂ + O₂ → 2H₂O", answer: "2,1,2", choices: ["1,1,1", "2,1,2", "2,2,1"], explain: "Two water molecules contain four hydrogen atoms and two oxygen atoms." },
  { question: "Balance: N₂ + H₂ → NH₃", equation: "N₂ + 3H₂ → 2NH₃", answer: "1,3,2", choices: ["1,3,2", "1,1,2", "2,3,1"], explain: "Two ammonia molecules contain two nitrogen atoms and six hydrogen atoms." },
  { question: "Balance: Fe + O₂ → Fe₂O₃", equation: "4Fe + 3O₂ → 2Fe₂O₃", answer: "4,3,2", choices: ["2,1,1", "4,3,2", "3,2,2", "2,3,1"], explain: "Both sides contain four iron atoms and six oxygen atoms." },
  { question: "Balance: Al + O₂ → Al₂O₃", equation: "4Al + 3O₂ → 2Al₂O₃", answer: "4,3,2", choices: ["4,3,2", "2,3,1", "2,1,2", "3,2,1"], explain: "Both sides contain four aluminium atoms and six oxygen atoms." },
  { question: "Balance: KClO₃ → KCl + O₂", equation: "2KClO₃ → 2KCl + 3O₂", answer: "2,2,3", choices: ["1,1,1", "2,2,3", "2,1,3", "3,2,2"], explain: "Two potassium chlorate units provide six oxygen atoms, forming three oxygen molecules." },
  { question: "Balance: C₃H₈ + O₂ → CO₂ + H₂O", equation: "C₃H₈ + 5O₂ → 3CO₂ + 4H₂O", answer: "1,5,3,4", choices: ["1,5,3,4", "1,3,3,4", "2,5,3,4", "1,4,3,2"], explain: "Count carbon, hydrogen and oxygen atoms on both sides." },
];

const PH_LEVELS = [
  { name: "Lemon juice", ph: 2, bucket: "Acidic" },
  { name: "Vinegar", ph: 3, bucket: "Acidic" },
  { name: "Coffee", ph: 5, bucket: "Acidic" },
  { name: "Pure water", ph: 7, bucket: "Neutral" },
  { name: "Baking soda solution", ph: 8.3, bucket: "Basic" },
  { name: "Soapy water", ph: 10, bucket: "Basic" },
  { name: "Tomato juice", ph: 4.2, bucket: "Acidic" },
  { name: "Black tea", ph: 5.5, bucket: "Acidic" },
  { name: "Milk of magnesia", ph: 10.5, bucket: "Basic" },
  { name: "Ammonia solution", ph: 11.5, bucket: "Basic" },
  { name: "Distilled water", ph: 7.0, bucket: "Neutral" },
  { name: "Egg white", ph: 8.2, bucket: "Basic" },
];

const HUNT_LEVELS = [
  { clue: "I am a colourless gas that makes up about 78% of Earth's atmosphere. Which element am I?", answer: "N", fact: "Nitrogen makes up most of Earth's atmosphere." },
  { clue: "My atoms have a full first electron shell. I am used to fill balloons and am a noble gas.", answer: "He", fact: "Helium has two electrons filling its first shell." },
  { clue: "I am a halogen used in disinfecting drinking water. My atoms have seven valence electrons.", answer: "Cl", fact: "Chlorine commonly gains one electron to form chloride ions." },
  { clue: "I am a transition metal, magnetic at room temperature, and my symbol is not the first two letters of my name.", answer: "Fe", fact: "Iron has the symbol Fe, from its Latin name ferrum." },
  { clue: "I am a metalloid widely used in computer chips and solar cells.", answer: "Si", fact: "Silicon is a semiconductor used in electronics." },
  { clue: "I am a noble gas used in bright advertising signs. My symbol has two letters and I glow reddish-orange.", answer: "Ne", fact: "Neon is a noble gas used in illuminated signs." },
  { clue: "I am the lightest element. Each neutral atom of mine has just one proton.", answer: "H", fact: "Hydrogen is the lightest and most abundant element in the universe." },
  { clue: "I am a soft alkali metal found in table salt compounds. My symbol comes from the Latin name natrium.", answer: "Na", fact: "Sodium is an alkali metal with symbol Na." },
  { clue: "I am a transition metal prized in jewellery and have the chemical symbol Au.", answer: "Au", fact: "Gold's symbol Au comes from the Latin aurum." },
  { clue: "I am a halogen that is liquid near room temperature and has a reddish-brown appearance.", answer: "Br", fact: "Bromine is one of the few elements that is liquid near room temperature." },
  { clue: "I am essential for respiration and make up about one-fifth of dry air.", answer: "O", fact: "Oxygen supports aerobic respiration." },
  { clue: "I am a noble gas often used in lamps and have the symbol Ar.", answer: "Ar", fact: "Argon is a relatively unreactive noble gas." },
];

const EXPERIMENTS = [
  { id: "atom", name: "Atom Explorer", icon: "⚛️", description: "Explore the periodic table and atomic facts." },
  { id: "ph", name: "pH Explorer", icon: "🧪", description: "Investigate acids, bases and neutral solutions." },
  { id: "reaction", name: "Reaction Lab", icon: "⚗️", description: "Study balanced equations and reaction models." },
  { id: "molecule", name: "Molecule Gallery", icon: "🧬", description: "Explore common molecules and their formulas." },
];

function shuffleOptions(items) {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function GameHeader({ title, subtitle, onBack, score, lives }) {
  return (
    <div className="chem-game-top">
      <button className="chem-back" onClick={onBack}>← Game world</button>
      <div className="chem-game-heading">
        <div><span className="chem-kicker">CHEMISTRY ARCADE</span><h2>{title}</h2><p>{subtitle}</p></div>
        <div className="chem-hud"><span>⭐ {score}</span><span>❤️ {lives}</span></div>
      </div>
    </div>
  );
}

export default function ChemistryLab({ onBack }) {
  const [screen, setScreen] = useState("world");
  const [game, setGame] = useState("");
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [completed, setCompleted] = useState(false);

  const [moleculeSlots, setMoleculeSlots] = useState([]);
  const [huntIndex, setHuntIndex] = useState(0);
  const [reactionIndex, setReactionIndex] = useState(0);
  const [phIndex, setPhIndex] = useState(0);
  const [phResults, setPhResults] = useState({});
  const [selectedElement, setSelectedElement] = useState(ELEMENTS[7]);
  const [elementSearch, setElementSearch] = useState("");
  const [selectedSample, setSelectedSample] = useState(PH_LEVELS[0]);

  const currentMolecule = MOLECULE_LEVELS[level % MOLECULE_LEVELS.length];
  const moleculeBlueprint = useMemo(() => {
    const counts = currentMolecule.atoms.reduce((result, symbol) => {
      result[symbol] = (result[symbol] || 0) + 1;
      return result;
    }, {});
    const originalOrder = Object.entries(counts);
    const shuffledOrder = shuffleOptions(originalOrder);

    // Make the blueprint visibly different from the molecule's original atom order
    // whenever there is more than one distinct element.
    if (
      shuffledOrder.length > 1 &&
      shuffledOrder.every(([symbol], index) => symbol === originalOrder[index][0])
    ) {
      [shuffledOrder[0], shuffledOrder[1]] = [shuffledOrder[1], shuffledOrder[0]];
    }
    return shuffledOrder;
  }, [level]);
  const currentHunt = HUNT_LEVELS[huntIndex % HUNT_LEVELS.length];
  const currentReaction = REACTION_LEVELS[reactionIndex % REACTION_LEVELS.length];
  const currentPh = PH_LEVELS[phIndex % PH_LEVELS.length];
  const huntOptions = useMemo(() => {
    const target = ELEMENTS.find((item) => item.symbol === currentHunt.answer);
    const distractors = shuffleOptions(ELEMENTS.filter((item) => item.symbol !== currentHunt.answer)).slice(0, 11);
    return shuffleOptions([...distractors, target]);
  }, [currentHunt]);

  const filteredElements = useMemo(
    () => ELEMENTS.filter((item) =>
      `${item.name} ${item.symbol} ${item.number}`.toLowerCase().includes(elementSearch.toLowerCase())
    ),
    [elementSearch]
  );

  function startGame(id) {
    setGame(id);
    setScreen("game");
    setScore(0);
    setLives(3);
    setLevel(0);
    setFeedback("");
    setCompleted(false);
    setMoleculeSlots([]);
    setHuntIndex(0);
    setReactionIndex(0);
    setPhIndex(0);
    setPhResults({});
  }

  function returnToWorld() {
    setScreen("world");
    setFeedback("");
    setCompleted(false);
  }

  function wrongAnswer(message = "Not quite! Try again.") {
    setLives((previous) => Math.max(0, previous - 1));
    setFeedback(message);
  }

  function finishLevel(points = 100) {
    setScore((previous) => previous + points);
    setFeedback("Correct! Great chemistry thinking. + " + points + " XP");
    setCompleted(true);
  }

  function nextLevel() {
    setLevel((previous) => previous + 1);
    setHuntIndex((previous) => previous + 1);
    setReactionIndex((previous) => previous + 1);
    setPhIndex((previous) => previous + 1);
    setMoleculeSlots([]);
    setFeedback("");
    setCompleted(false);
  }

  function chooseMoleculeAtom(symbol) {
    if (completed || lives <= 0) return;
    const next = [...moleculeSlots, symbol];
    setMoleculeSlots(next);
    const needed = currentMolecule.atoms;
    const counts = (arr) => arr.reduce((map, item) => {
      map[item] = (map[item] || 0) + 1;
      return map;
    }, {});
    const got = counts(next);
    const want = counts(needed);
    const total = Object.values(got).reduce((a, b) => a + b, 0);

    if (total === needed.length) {
      const correct = Object.keys(want).every((key) => want[key] === (got[key] || 0));
      if (correct) finishLevel(150);
      else wrongAnswer("Those atoms don't match the target formula. Reset the build and try again.");
    }
  }

  function chooseHuntElement(symbol) {
    if (completed || lives <= 0) return;
    if (symbol === currentHunt.answer) finishLevel(100 + Math.min(level, 10) * 25);
    else wrongAnswer("That's not the element. Check the clue and try another tile.");
  }

  function chooseReaction(answer) {
    if (completed || lives <= 0) return;
    if (answer === currentReaction.answer) finishLevel(150 + Math.min(level, 10) * 20);
    else wrongAnswer("The equation is not balanced yet. Count each type of atom on both sides.");
  }

  function classifyPh(bucket) {
    if (completed || lives <= 0) return;
    if (bucket === currentPh.bucket) finishLevel(100 + Math.min(level, 10) * 15);
    else wrongAnswer("Try again. Remember: below 7 is acidic, 7 is neutral, above 7 is basic.");
  }

  const gameOver = lives <= 0;
  const totalLevels = 4;

  function renderGame() {
    if (game === "molecule") {
      return (
        <>
          <GameHeader title="Molecule Forge" subtitle="Build the target molecule from the atom inventory." onBack={returnToWorld} score={score} lives={lives} />
          <section className="chem-play-area">
            <div className="chem-level-line"><span>LEVEL {level + 1}</span><span>MISSION: BUILD THE MOLECULE</span></div>
            <div className="chem-target-card">
              <span>MYSTERY MOLECULE · LEVEL {level + 1}</span>
              <strong>?</strong>
              <h3>Forge the molecule from its atom blueprint</h3>
              <p>{currentMolecule.hint}</p>
              <div className="chem-molecule-blueprint">
                <b>ATOM BLUEPRINT — REQUIRED ELEMENTS</b>
                <div>
                  {moleculeBlueprint.map(([symbol, count]) => (
                    <span key={symbol}><strong>{symbol}</strong><small>× {count}</small></span>
                  ))}
                </div>
                <small>Use these elements and quantities to fill the assembly slots. The molecule's name and formula stay hidden until you succeed.</small>
              </div>
            </div>
            <div className="chem-build-zone">
              <div className="chem-build-title"><strong>Assembly platform</strong><span>{moleculeSlots.length}/{currentMolecule.atoms.length} atoms placed</span></div>
              <div className="chem-slots">
                {currentMolecule.atoms.map((_, index) => (
                  <div className={`chem-slot ${moleculeSlots[index] ? "filled" : ""}`} key={index}>{moleculeSlots[index] || "+"}</div>
                ))}
              </div>
              <div className="chem-inventory-label">ATOM INVENTORY — SELECT AN ATOM</div>
              <div className="chem-inventory">
                {["H", "O", "C", "N", "Cl", "Na", "S", "K", "Fe", "Br"].map((symbol) => (
                  <button key={symbol} onClick={() => chooseMoleculeAtom(symbol)} disabled={completed || gameOver}>
                    <strong>{symbol}</strong><small>{ELEMENTS.find((item) => item.symbol === symbol)?.name}</small>
                  </button>
                ))}
              </div>
              <button className="chem-secondary" onClick={() => { setMoleculeSlots([]); setFeedback(""); setCompleted(false); }}>↻ Clear assembly</button>
            </div>
            {completed && <div className="chem-success"><strong>🧬 Molecule created!</strong><p>You assembled {currentMolecule.formula} correctly.</p><button onClick={nextLevel}>Next molecule →</button></div>}
          </section>
        </>
      );
    }

    if (game === "hunt") {
      return (
        <>
          <GameHeader title="Element Hunter" subtitle="Search the periodic table and find the element described." onBack={returnToWorld} score={score} lives={lives} />
          <section className="chem-play-area">
            <div className="chem-level-line"><span>MISSION {level + 1}</span><span>ELEMENT DETECTIVE</span></div>
            <div className="chem-clue"><span>🔎 CLASSIFIED ELEMENT CLUE</span><h2>{currentHunt.clue}</h2><p>Atomic numbers are hidden. Use the clue and your chemistry knowledge to identify the element.</p></div>
           <div className="chem-hunt-grid">
              {huntOptions.map((element) => (
                <button
                  key={element.symbol}
                  onClick={() => chooseHuntElement(element.symbol)}
                  disabled={completed || gameOver}
                >
                  <strong>{element.symbol}</strong>
                  <span>{element.name}</span>
                </button>
              ))}
            </div>
            {completed && <div className="chem-success"><strong>🎯 Element discovered!</strong><p>{currentHunt.fact}</p><button onClick={nextLevel}>Next mission →</button></div>}
          </section>
        </>
      );
    }

    if (game === "reaction") {
      return (
        <>
          <GameHeader title="Reaction Reactor" subtitle="Balance chemical equations to power up the reactor." onBack={returnToWorld} score={score} lives={lives} />
          <section className="chem-play-area">
            <div className="chem-level-line"><span>REACTOR LEVEL {level + 1}</span><span>MISSION: BALANCE THE EQUATION</span></div>
            <div className="chem-reactor-visual"><span>⚗️</span><div><small>REACTOR CORE</small><strong>{completed ? "POWER RESTORED" : "AWAITING EQUATION"}</strong></div></div>
            <div className="chem-equation-challenge"><span>CHEMISTRY CHALLENGE</span><h2>{currentReaction.question}</h2><p>Choose the correct coefficient sequence: reactant 1, reactant 2, product.</p></div>
            <div className="chem-answer-options">
              {currentReaction.choices.map((choice) => (
                <button key={choice} onClick={() => chooseReaction(choice)} disabled={completed || gameOver}>{choice.split(",").join(" : ")}</button>
              ))}
            </div>
            {completed && <div className="chem-success"><strong>⚡ Reactor activated!</strong><p>{currentReaction.equation}</p><p>{currentReaction.explain}</p><button onClick={nextLevel}>Next reaction →</button></div>}
          </section>
        </>
      );
    }

    if (game === "ph") {
      return (
        <>
          <GameHeader title="pH Sorting Challenge" subtitle="Classify virtual samples as acidic, neutral or basic." onBack={returnToWorld} score={score} lives={lives} />
          <section className="chem-play-area">
            <div className="chem-level-line"><span>ROUND {level + 1}</span><span>MISSION: SORT THE SAMPLE</span></div>
            <div className="chem-sample-challenge">
              <span>UNKNOWN SOLUTION · SAMPLE #{(phIndex % PH_LEVELS.length) + 1}</span>
              <div className="chem-beaker-game" style={{ background: currentPh.ph <= 3 ? "#e65b52" : currentPh.ph < 6.5 ? "#e8a64b" : currentPh.ph <= 7.5 ? "#58b98b" : currentPh.ph < 11 ? "#438ed0" : "#7859bd" }}>🧪</div>
              <h2>Mystery solution</h2>
              <p>The sample's pH meter is covered, but its universal-indicator test is visible.</p>
              <div className="chem-indicator-result">
                <b>OBSERVED INDICATOR COLOUR</b>
                <span>{currentPh.ph <= 3 ? "RED" : currentPh.ph < 6.5 ? "ORANGE / YELLOW" : currentPh.ph <= 7.5 ? "GREEN" : currentPh.ph < 11 ? "BLUE" : "PURPLE"}</span>
              </div>
              <div className="chem-indicator-key">
                <b>INDICATOR GUIDE</b>
                <span><i style={{ background: "#e65b52" }} /> Red / orange = acidic</span>
                <span><i style={{ background: "#58b98b" }} /> Green = neutral</span>
                <span><i style={{ background: "#438ed0" }} /> Blue / purple = basic</span>
              </div>
              <small>Use the indicator result and guide to classify the solution. Its identity and exact pH are revealed after your answer.</small>
            </div>
            <div className="chem-sort-buckets">
              {["Acidic", "Neutral", "Basic"].map((bucket) => (
                <button className={`chem-bucket chem-bucket-${bucket.toLowerCase()}`} key={bucket} onClick={() => classifyPh(bucket)} disabled={completed || gameOver}>
                  <span>{bucket === "Acidic" ? "🍋" : bucket === "Neutral" ? "💧" : "🧼"}</span><strong>{bucket}</strong><small>{bucket === "Acidic" ? "pH below 7" : bucket === "Neutral" ? "pH around 7" : "pH above 7"}</small>
                </button>
              ))}
            </div>
            {completed && <div className="chem-success"><strong>🧪 Correct classification!</strong><p>{currentPh.name} (pH {currentPh.ph}) is {currentPh.bucket.toLowerCase()} in this learning model.</p><button onClick={nextLevel}>Next sample →</button></div>}
          </section>
        </>
      );
    }
    return null;
  }

  return (
    <main className="chem-world">
      {screen === "world" && (
        <>
          <header className="chem-world-header">
            <div>
              <span className="chem-kicker">EDUGENIUS • SCIENCE GAME WORLD</span>
              <h1>Chemistry <span>Adventure</span> 🧪</h1>
              <p>Enter the lab, complete missions, solve chemistry puzzles and earn XP.</p>
            </div>
            <button className="chem-back" onClick={onBack}>← Dashboard</button>
          </header>

          <section className="chem-world-hero">
            <div className="chem-hero-copy">
              <span className="chem-world-badge">NEW • PLAYABLE CHEMISTRY MISSIONS</span>
              <h2>Welcome to the<br /><em>Reaction Zone.</em></h2>
              <p>Every molecule has a mission. Every reaction is a puzzle. Are you ready to become a Chemistry Master?</p>
              <button onClick={() => startGame("hunt")}>Start adventure <span>→</span></button>
            </div>
            <div className="chem-hero-art"><div className="chem-orb chem-orb-one">Na</div><div className="chem-orb chem-orb-two">Cl</div><div className="chem-orb chem-orb-three">O</div><div className="chem-flask">⚗️</div><div className="chem-hero-ring" /></div>
          </section>

          <section className="chem-world-stats">
            <div><span>🧬</span><strong>4</strong><small>Playable games</small></div>
            <div><span>⚛️</span><strong>118</strong><small>Elements to discover</small></div>
            <div><span>🏆</span><strong>12+</strong><small>Mission stages</small></div>
            <div><span>⭐</span><strong>XP</strong><small>Earn as you play</small></div>
          </section>

          <div className="chem-world-section-title"><div><span className="chem-kicker">CHOOSE YOUR MISSION</span><h2>Enter a game zone</h2><p>Play each game and improve your chemistry skills.</p></div></div>

          <section className="chem-game-grid">
            <button className="chem-game-card chem-card-purple" onClick={() => startGame("hunt")}><span className="chem-game-icon">🔎</span><span className="chem-game-level">DISCOVERY • 12 MISSIONS</span><strong>Element Hunter</strong><p>Search the periodic table, solve clues and discover mystery elements.</p><span className="chem-card-play">Play game →</span></button>
            <button className="chem-game-card chem-card-blue" onClick={() => startGame("molecule")}><span className="chem-game-icon">🧬</span><span className="chem-game-level">PUZZLE • 8 LEVELS</span><strong>Molecule Forge</strong><p>Choose atoms from your inventory and assemble the target molecule.</p><span className="chem-card-play">Play game →</span></button>
            <button className="chem-game-card chem-card-orange" onClick={() => startGame("reaction")}><span className="chem-game-icon">⚗️</span><span className="chem-game-level">CHALLENGE • 6 LEVELS</span><strong>Reaction Reactor</strong><p>Balance equations and restore power to the virtual reaction reactor.</p><span className="chem-card-play">Play game →</span></button>
            <button className="chem-game-card chem-card-green" onClick={() => startGame("ph")}><span className="chem-game-icon">🧪</span><span className="chem-game-level">ARCADE • 12 ROUNDS</span><strong>pH Sorting Challenge</strong><p>Classify samples and master acids, bases and neutral solutions.</p><span className="chem-card-play">Play game →</span></button>
          </section>

          <section className="chem-free-lab">
            <div><span className="chem-kicker">OPEN LAB</span><h2>Explore without missions</h2><p>Use the learning tools whenever you want to study at your own pace.</p></div>
            <button onClick={() => setScreen("explore")}>Open free exploration →</button>
          </section>
        </>
      )}

      {screen === "game" && (
        <>
          {renderGame()}
          {feedback && <div className={`chem-feedback ${completed ? "good" : "try"}`}>{feedback}</div>}
          {gameOver && <div className="chem-game-over"><strong>Mission failed!</strong><p>You ran out of lives. Restart the game and try again.</p><button onClick={() => startGame(game)}>Retry mission ↻</button><button className="chem-secondary" onClick={returnToWorld}>Return to game world</button></div>}
          <div className="chem-game-footer"><span>EDUGENIUS CHEMISTRY ARCADE</span><span>Learn • Experiment • Level Up</span></div>
        </>
      )}

      {screen === "explore" && (
        <>
          <div className="chem-game-top"><button className="chem-back" onClick={() => setScreen("world")}>← Game world</button><div><span className="chem-kicker">FREE EXPLORATION</span><h2>Chemistry Study Zone</h2><p>Explore elements, pH samples, reactions and molecules.</p></div></div>
          <section className="chem-explore-grid">
            {EXPERIMENTS.map((item) => <button key={item.id} className={game === item.id ? "selected" : ""} onClick={() => setGame(item.id)}><span>{item.icon}</span><strong>{item.name}</strong><small>{item.description}</small></button>)}
          </section>

          {game === "atom" && (
            <section className="chem-explore-panel">
              <h3>Periodic Table Explorer</h3>
              <input value={elementSearch} onChange={(e) => setElementSearch(e.target.value)} placeholder="Search element name, symbol or atomic number..." />
              <div className="chem-periodic-grid">{filteredElements.map((item) => <button key={item.symbol} className={selectedElement.symbol === item.symbol ? "selected" : ""} onClick={() => setSelectedElement(item)}><small>{item.number}</small><strong>{item.symbol}</strong><span>{item.name}</span></button>)}</div>
              <div className="chem-element-info"><strong>{selectedElement.name} ({selectedElement.symbol})</strong><p>Atomic number: {selectedElement.number} · Category: {selectedElement.category}</p></div>
            </section>
          )}

          {game === "ph" && (
            <section className="chem-explore-panel">
              <h3>pH Explorer</h3>
              <div className="chem-ph-sample-grid">{PH_LEVELS.map((sample) => <button key={sample.name} className={selectedSample.name === sample.name ? "selected" : ""} onClick={() => setSelectedSample(sample)}><strong>{sample.name}</strong><span>pH {sample.ph}</span><small>{sample.bucket}</small></button>)}</div>
              <div className="chem-ph-meter"><div style={{ left: `${(selectedSample.ph / 14) * 100}%` }} /><span>{selectedSample.ph}</span></div>
              <p>{selectedSample.name} is classified as {selectedSample.bucket.toLowerCase()} in this illustrative model.</p>
            </section>
          )}

          {game === "reaction" && (
            <section className="chem-explore-panel">
              <h3>Reaction Equation Library</h3>
              {REACTION_LEVELS.map((item) => <div className="chem-library-row" key={item.equation}><strong>{item.equation}</strong><p>{item.explain}</p></div>)}
              <p className="chem-safety-note">These are curated digital learning examples, not instructions for mixing real chemicals.</p>
            </section>
          )}

          {game === "molecule" && (
            <section className="chem-explore-panel">
              <h3>Molecule Gallery</h3>
              <div className="chem-molecule-gallery">{MOLECULE_LEVELS.map((item) => <div key={item.formula}><strong>{item.formula}</strong><h4>{item.name}</h4><p>{item.hint}</p></div>)}</div>
            </section>
          )}
        </>
      )}
      <style>{`

/* Gameplay clues: molecule blueprint and pH indicator readout */
.chem-molecule-blueprint { margin-top: 14px; padding: 13px; border: 1px solid #526b89; border-radius: 12px; background: #101d30; text-align: left; }
.chem-molecule-blueprint > b, .chem-indicator-result > b, .chem-indicator-key > b { display: block; margin-bottom: 9px; color: #9db4ce; font-size: 10px; letter-spacing: .08em; }
.chem-molecule-blueprint > div { display: flex; flex-wrap: wrap; gap: 8px; }
.chem-molecule-blueprint > div > span { display: inline-flex; align-items: center; gap: 8px; padding: 8px 12px; border: 1px solid #4a6786; border-radius: 9px; background: #203550; color: #fff; }
.chem-molecule-blueprint > div strong { font-size: 17px; }
.chem-molecule-blueprint > div small { color: #b9cce0; }
.chem-molecule-blueprint > small { display: block; margin-top: 10px; color: #a9bdd3; line-height: 1.5; }
.chem-indicator-result, .chem-indicator-key { margin: 12px auto 0; padding: 11px 13px; max-width: 440px; border: 1px solid #526b89; border-radius: 10px; background: #101d30; text-align: left; }
.chem-indicator-result > span { display: inline-block; padding: 6px 11px; border-radius: 7px; background: #263c56; color: #fff; font-size: 13px; font-weight: 900; letter-spacing: .08em; }
.chem-indicator-key { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.chem-indicator-key > b { grid-column: 1 / -1; }
.chem-indicator-key > span { display: flex; align-items: center; gap: 6px; color: #c5d4e5; font-size: 10px; }
.chem-indicator-key i { width: 11px; height: 11px; flex: 0 0 11px; border-radius: 50%; }
@media (max-width: 600px) { .chem-indicator-key { grid-template-columns: 1fr; } }
`}</style>
      <footer className="chem-world-footer">EduGenius Chemistry Adventure · Learn by playing.</footer>
    </main>
  );
}
