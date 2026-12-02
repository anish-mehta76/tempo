/** Bundled starter deck: original MCAT review cards written for Tempo.
 *  Not derived from any Anki deck or textbook. Concise, one idea per card. */
import type { Card, Deck, Millis } from '../types';
import type { TempoStorage } from '../storage';

export const MCAT_SEED_DECK_ID = 'seed-mcat';

type Subject = 'biology' | 'biochemistry' | 'general-chemistry' | 'organic-chemistry' | 'physics' | 'psych-soc';

const RAW: ReadonlyArray<readonly [Subject, string, string]> = [
  /* ---- Biology ---- */
  ['biology', 'Where in the cell does the citric acid cycle run?', 'In the mitochondrial matrix.'],
  ['biology', 'Which phase of mitosis lines chromosomes up at the cell’s equator?', 'Metaphase.'],
  ['biology', 'In meiosis, when do homologous chromosomes separate?', 'Anaphase I. Sister chromatids separate later, in anaphase II.'],
  ['biology', 'Which pancreatic cells release insulin, and what does insulin do to blood glucose?', 'Beta cells of the islets; insulin lowers blood glucose by promoting uptake and storage.'],
  ['biology', 'Which ion floods into a neuron to depolarize it during an action potential?', 'Sodium (Na⁺), through voltage-gated Na⁺ channels.'],
  ['biology', 'What is the role of myelin on an axon?', 'It insulates the axon so the signal jumps between nodes of Ranvier (saltatory conduction), speeding transmission.'],
  ['biology', 'Which part of the nephron is the main target of ADH (vasopressin)?', 'The collecting duct. ADH inserts aquaporins so more water is reabsorbed.'],
  ['biology', 'Name the hormone the corpus luteum secretes to maintain the uterine lining.', 'Progesterone.'],
  ['biology', 'Which blood vessels carry deoxygenated blood away from the heart?', 'The pulmonary arteries, heading to the lungs.'],
  ['biology', 'In the small intestine, what is the job of villi and microvilli?', 'They greatly increase surface area for nutrient absorption.'],
  ['biology', 'What does bile do in digestion, and where is it made?', 'Made in the liver (stored in the gallbladder); it emulsifies fats so lipases can work.'],
  ['biology', 'Which immune cells mature in the thymus?', 'T cells.'],
  ['biology', 'What do plasma cells produce?', 'Antibodies. Plasma cells are differentiated B cells.'],
  ['biology', 'In a cross of two heterozygotes (Aa × Aa), what phenotypic ratio is expected for a dominant trait?', '3 dominant : 1 recessive.'],
  ['biology', 'What is the sliding-filament role of calcium in skeletal muscle?', 'Ca²⁺ binds troponin, shifting tropomyosin off actin’s myosin-binding sites so cross-bridges can form.'],

  /* ---- Biochemistry ---- */
  ['biochemistry', 'How does a competitive inhibitor affect Km and Vmax?', 'Apparent Km rises; Vmax is unchanged (enough substrate outcompetes the inhibitor).'],
  ['biochemistry', 'How does a noncompetitive inhibitor affect Km and Vmax?', 'Vmax falls; Km is unchanged.'],
  ['biochemistry', 'What does Km represent in Michaelis–Menten kinetics?', 'The substrate concentration at which the reaction runs at half of Vmax.'],
  ['biochemistry', 'Which amino acid has no chiral alpha carbon?', 'Glycine (its side chain is a hydrogen).'],
  ['biochemistry', 'Which two amino acids contain sulfur?', 'Cysteine and methionine.'],
  ['biochemistry', 'What bond links amino acids together in a protein?', 'The peptide (amide) bond, formed by a condensation reaction.'],
  ['biochemistry', 'Which level of protein structure is defined by alpha helices and beta sheets?', 'Secondary structure, held together by backbone hydrogen bonds.'],
  ['biochemistry', 'What is the net ATP yield of glycolysis per glucose?', '2 ATP (4 made, 2 invested), plus 2 NADH and 2 pyruvate.'],
  ['biochemistry', 'What is the rate-limiting enzyme of glycolysis?', 'Phosphofructokinase-1 (PFK-1).'],
  ['biochemistry', 'In the electron transport chain, what is the final electron acceptor?', 'Molecular oxygen (O₂), which is reduced to water.'],
  ['biochemistry', 'Which DNA bases are purines?', 'Adenine and guanine (two-ring structures).'],
  ['biochemistry', 'In which direction does DNA polymerase synthesize a new strand?', '5′ to 3′, reading the template 3′ to 5′.'],
  ['biochemistry', 'Which enzyme converts RNA into DNA?', 'Reverse transcriptase.'],

  /* ---- General chemistry ---- */
  ['general-chemistry', 'What is the pH of a buffer when [A⁻] equals [HA]?', 'pH = pKa (from Henderson–Hasselbalch, log 1 = 0).'],
  ['general-chemistry', 'If ΔH < 0 and ΔS > 0, when is a reaction spontaneous?', 'At all temperatures, since ΔG = ΔH − TΔS is always negative.'],
  ['general-chemistry', 'What does a catalyst change about a reaction?', 'It lowers activation energy and speeds both directions. It does not change ΔG or the equilibrium constant.'],
  ['general-chemistry', 'At STP, what volume does one mole of an ideal gas occupy?', 'About 22.4 L.'],
  ['general-chemistry', 'Which way does adding product shift an equilibrium?', 'Toward the reactants (Le Châtelier’s principle).'],
  ['general-chemistry', 'In a galvanic cell, where does oxidation happen?', 'At the anode. (Reduction happens at the cathode.)'],
  ['general-chemistry', 'Across a period, how does atomic radius change, and why?', 'It decreases, because effective nuclear charge rises while electrons fill the same shell.'],
  ['general-chemistry', 'Which element is the most electronegative?', 'Fluorine.'],
  ['general-chemistry', 'What is a colligative property? Give one example.', 'A property that depends on the number of dissolved particles, not their identity — e.g. boiling point elevation.'],
  ['general-chemistry', 'What is the molecular geometry of a molecule with four bonding pairs and no lone pairs on the central atom?', 'Tetrahedral, with bond angles of about 109.5°.'],

  /* ---- Organic chemistry ---- */
  ['organic-chemistry', 'What is the stereochemical outcome of an SN2 reaction at a chiral carbon?', 'Inversion of configuration (backside attack).'],
  ['organic-chemistry', 'Which substrates favor SN1 reactions?', 'Tertiary (and resonance-stabilized) substrates, which form stable carbocations; polar protic solvents help.'],
  ['organic-chemistry', 'What are enantiomers?', 'Non-superimposable mirror-image stereoisomers.'],
  ['organic-chemistry', 'Which functional group does IR spectroscopy reveal with a strong, sharp peak near 1700 cm⁻¹?', 'A carbonyl (C=O).'],
  ['organic-chemistry', 'What does a broad IR absorption around 3200–3550 cm⁻¹ usually indicate?', 'An O–H group from an alcohol (hydrogen bonded).'],
  ['organic-chemistry', 'What is formed when an aldehyde is oxidized?', 'A carboxylic acid.'],
  ['organic-chemistry', 'Which product does a strong, bulky base favor in elimination?', 'The less substituted (Hofmann) alkene.'],
  ['organic-chemistry', 'What makes a compound aromatic (Hückel’s rule)?', 'Cyclic, planar, fully conjugated, with 4n + 2 π electrons.'],
  ['organic-chemistry', 'What does a chiral molecule do to plane-polarized light?', 'It rotates it; enantiomers rotate it by equal amounts in opposite directions.'],

  /* ---- Physics ---- */
  ['physics', 'What is the SI unit of electrical resistance?', 'The ohm (Ω), equal to one volt per ampere.'],
  ['physics', 'How do resistors combine in series?', 'They add directly: R_total = R₁ + R₂ + …'],
  ['physics', 'An object is dropped from rest. Ignoring air resistance, how fast is it moving after 2 s?', 'About 20 m/s (v = gt, with g ≈ 10 m/s²).'],
  ['physics', 'What happens to kinetic energy if speed doubles?', 'It quadruples, since KE = ½mv².'],
  ['physics', 'State the continuity equation for an incompressible fluid.', 'A₁v₁ = A₂v₂: flow speeds up where the pipe narrows.'],
  ['physics', 'What does Bernoulli’s principle predict about pressure where a fluid flows faster?', 'The pressure is lower there.'],
  ['physics', 'A converging lens forms an image of an object placed inside its focal length. Describe the image.', 'Virtual, upright and magnified, on the same side as the object.'],
  ['physics', 'How does sound intensity level change when intensity increases tenfold?', 'It rises by 10 dB.'],
  ['physics', 'What is the work done by a force perpendicular to an object’s displacement?', 'Zero, because W = Fd·cos 90° = 0.'],

  /* ---- Psychology & sociology ---- */
  ['psych-soc', 'What is classical conditioning?', 'Learning in which a neutral stimulus, paired with one that already triggers a response, comes to trigger that response on its own.'],
  ['psych-soc', 'Negative reinforcement versus punishment: what is the difference?', 'Negative reinforcement removes something unpleasant to increase a behavior; punishment aims to decrease a behavior.'],
  ['psych-soc', 'What is the fundamental attribution error?', 'Overweighting personality and underweighting the situation when explaining other people’s behavior.'],
  ['psych-soc', 'Define the bystander effect.', 'People are less likely to help someone in need when other onlookers are present.'],
  ['psych-soc', 'Which brain region is most associated with forming new explicit memories?', 'The hippocampus.'],
  ['psych-soc', 'What does Weber’s law describe?', 'The smallest noticeable change in a stimulus is a constant proportion of the original stimulus.'],
  ['psych-soc', 'In Piaget’s theory, which stage brings object permanence?', 'The sensorimotor stage (birth to about 2 years).'],
  ['psych-soc', 'What is cognitive dissonance?', 'Discomfort from holding conflicting beliefs or acting against one’s beliefs, which motivates people to reduce the conflict.'],
  ['psych-soc', 'What is social mobility?', 'Movement of individuals or groups between positions in a social hierarchy, such as income or class.'],
  ['psych-soc', 'Distinguish a primary group from a secondary group.', 'Primary groups are small, close and lasting (family, close friends); secondary groups are larger, impersonal and goal-focused (coworkers, classmates).'],
];

const SUBJECT_LABEL: Record<Subject, string> = {
  biology: 'Biology',
  biochemistry: 'Biochemistry',
  'general-chemistry': 'General Chemistry',
  'organic-chemistry': 'Organic Chemistry',
  physics: 'Physics',
  'psych-soc': 'Psychology & Sociology',
};

export function mcatSeedDeck(now: Millis): Deck {
  return {
    id: MCAT_SEED_DECK_ID,
    name: 'MCAT Essentials',
    description: 'Original starter cards across biology, biochemistry, chemistry, physics and psych/soc.',
    exam: 'MCAT',
    createdAt: now,
    isSeed: true,
  };
}

/** The seed cards. Ids are stable ('mcat-001' …) so progress survives app updates. */
export function mcatSeedCards(now: Millis): Card[] {
  return RAW.map(([subject, front, back], i) => ({
    id: `mcat-${String(i + 1).padStart(3, '0')}`,
    deckId: MCAT_SEED_DECK_ID,
    front,
    back,
    tags: [SUBJECT_LABEL[subject]],
    createdAt: now + i, // keeps the authored order stable
  }));
}

/** Installs the MCAT deck when the library is empty, and marks it active.
 *  Returns true if it installed anything. Safe to call on every launch. */
export async function seedIfEmpty(storage: TempoStorage, now: Millis = Date.now()): Promise<boolean> {
  const decks = await storage.listDecks();
  if (decks.length > 0) return false;
  await storage.saveDeck(mcatSeedDeck(now));
  await storage.saveCards(mcatSeedCards(now));
  const settings = await storage.getSettings();
  if (!settings.activeDeckIds.includes(MCAT_SEED_DECK_ID)) {
    await storage.saveSettings({ ...settings, activeDeckIds: [...settings.activeDeckIds, MCAT_SEED_DECK_ID] });
  }
  return true;
}
