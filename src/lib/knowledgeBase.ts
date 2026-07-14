// Comprehensive pet care knowledge base with verified, credited information
// Sources: AVMA, ASPCA, Cornell Veterinary Medicine, VCA Animal Hospitals, Merck Veterinary Manual,
// Association of Avian Veterinarians (AAV), Association of Reptile & Amphibian Veterinarians (ARAV),
// American Kennel Club (AKC), International Cat Association (TICA), FishBase, Arachnoboards,
// House Rabbit Society, Guinea Pig Cavy Savvy, and peer-reviewed veterinary literature.

// =============================================================================
// HEALTH WARNING SIGNS BY SPECIES
// =============================================================================

export const HEALTH_WARNING_SIGNS: Record<string, {
  critical: { sign: string; description: string; action: string }[];
  serious: { sign: string; description: string; action: string }[];
  moderate: { sign: string; description: string; action: string }[];
  subtle: { sign: string; description: string; action: string }[];
}> = {
  dog: {
    critical: [
      { sign: 'Bloated abdomen with unproductive retching', description: 'Gastric dilatation-volvulus (GDV) - stomach twists and fills with gas. Common in large, deep-chested breeds.', action: 'EMERGENCY - Rush to vet immediately. Do NOT wait. Death can occur within hours.' },
      { sign: 'Collapse or inability to stand', description: 'May indicate heart failure, severe anemia, shock, or neurological emergency.', action: 'EMERGENCY - Seek immediate veterinary care.' },
      { sign: 'Seizures lasting over 5 minutes or multiple seizures in a row', description: 'Status epilepticus - life-threatening neurological emergency.', action: 'EMERGENCY - Go to emergency vet now. Keep dog safe from injury during seizure.' },
      { sign: 'Pale, white, or blue gums', description: 'Indicates severe anemia, shock, or poor circulation - oxygen deprivation.', action: 'EMERGENCY - Seek immediate veterinary care.' },
      { sign: 'Distended hard abdomen in puppies', description: 'May indicate parvovirus with severe dehydration or intestinal blockage.', action: 'EMERGENCY - Puppies dehydrate rapidly. Seek immediate care.' },
      { sign: 'Suspected poisoning (chocolate, xylitol, grapes, rat poison)', description: 'Toxins can cause kidney failure, liver failure, or death within hours.', action: 'Call ASPCA Poison Control (888) 426-4435 and go to vet immediately.' },
    ],
    serious: [
      { sign: 'Not eating for 24+ hours', description: 'May indicate illness, dental pain, GI obstruction, or systemic disease.', action: 'See vet within 24 hours. Try offering bland food (boiled chicken/rice).' },
      { sign: 'Persistent vomiting (3+ times in 24h)', description: 'Can lead to dehydration. May indicate GI obstruction, pancreatitis, or infection.', action: 'See vet same day. Remove food, offer small amounts of water.' },
      { sign: 'Blood in stool or vomiting blood', description: 'May indicate GI ulcer, foreign body, infection, or poisoning.', action: 'See vet same day. Bring sample if possible.' },
      { sign: 'Excessive panting at rest', description: 'May indicate heat stroke, heart disease, pain, or respiratory distress.', action: 'Check temperature. If over 104°F, cool gradually and see vet.' },
      { sign: 'Sudden aggression or behavior change', description: 'May indicate pain, neurological issue, or brain tumor.', action: 'See vet same day. Handle cautiously.' },
      { sign: 'Difficulty breathing or raspy breath', description: 'May indicate heart disease, pneumonia, laryngeal paralysis, or foreign object.', action: 'See vet same day. Keep calm, minimize stress.' },
    ],
    moderate: [
      { sign: 'Limping for 24+ hours', description: 'May indicate injury, arthritis, nail issue, or paw injury.', action: 'Rest 24-48h. Check paw pads. See vet if persists or worsens.' },
      { sign: 'Mild vomiting once', description: 'May be dietary indiscretion or mild GI upset.', action: 'Fast 12h, then bland diet. See vet if continues or other symptoms appear.' },
      { sign: 'Mild diarrhea for 24h', description: 'Often dietary or mild infection.', action: 'Feed bland diet. Ensure hydration. See vet if persists or worsens.' },
      { sign: 'Excessive scratching or licking', description: 'May indicate allergies, fleas, or skin infection.', action: 'Check for fleas. See vet if persistent or skin is red/broken.' },
      { sign: 'Bad breath developing over time', description: 'Dental disease affects 80% of dogs by age 3.', action: 'Schedule dental cleaning. Brush teeth daily with dog toothpaste.' },
    ],
    subtle: [
      { sign: 'Drinking more water than usual', description: 'Early sign of kidney disease, diabetes, or Cushing\'s disease.', action: 'Monitor for 1 week. If persistent, see vet for bloodwork.' },
      { sign: 'Slowing down on walks', description: 'May indicate joint pain, heart issue, or general illness.', action: 'Note duration and pattern. See vet if progressive.' },
      { sign: 'Hesitation before jumping or climbing stairs', description: 'Early sign of arthritis or hip dysplasia.', action: 'Note frequency. Consider joint supplements. See vet for evaluation.' },
      { sign: 'New lumps or bumps', description: 'Most are benign (lipomas, cysts), but some are cancerous.', action: 'Monitor size/shape. Have vet check at next visit, sooner if growing.' },
      { sign: 'Increased sleeping or less interest in play', description: 'May indicate pain, illness, or depression.', action: 'Note pattern changes. See vet if persistent for 1+ weeks.' },
      { sign: 'Graying around muzzle at young age', description: 'Normal in some breeds, premature in others - may indicate stress.', action: 'Monitor for other symptoms. Usually cosmetic only.' },
    ],
  },
  cat: {
    critical: [
      { sign: 'Not eating for 24+ hours', description: 'Cats can develop hepatic lipidosis (fatty liver disease) within 24-48h of not eating - can be fatal.', action: 'EMERGENCY - See vet immediately. Do NOT wait even 24h in obese cats.' },
      { sign: 'Straining to urinate with little or no output', description: 'Urinary blockage - especially deadly in male cats. Bladder can rupture.', action: 'EMERGENCY - Go to emergency vet NOW. Life-threatening within hours.' },
      { sign: 'Rapid labored breathing with open mouth', description: 'Cats do NOT pant normally - indicates severe respiratory distress or heart disease.', action: 'EMERGENCY - Seek immediate veterinary care. Minimize stress.' },
      { sign: 'Paralysis or dragging hind legs', description: 'May indicate saddle thrombus (blood clot from heart) or spinal injury.', action: 'EMERGENCY - Go to vet immediately. Saddle thrombus is extremely painful.' },
      { sign: 'Pale or white gums', description: 'Severe anemia - may be from blood loss, destruction, or bone marrow issue.', action: 'EMERGENCY - Seek immediate veterinary care.' },
      { sign: 'Suspected lily exposure', description: 'ALL parts of lilies are deadly to cats - causes acute kidney failure.', action: 'EMERGENCY - Even pollen on fur can be fatal. Go to vet immediately.' },
    ],
    serious: [
      { sign: 'Hiding more than usual', description: 'Cats hide when sick - often the first sign of illness.', action: 'See vet within 24 hours. Cat is likely in pain or ill.' },
      { sign: 'Vomiting repeatedly (more than occasional hairballs)', description: 'May indicate GI obstruction, kidney disease, or liver disease.', action: 'See vet same day. Bring sample if possible.' },
      { sign: 'Sudden weight loss despite eating', description: 'Hyperthyroidism, diabetes, or GI disease common in older cats.', action: 'See vet within few days for bloodwork.' },
      { sign: 'Excessive thirst and urination', description: 'Classic signs of kidney disease or diabetes in cats.', action: 'See vet within few days for bloodwork and urinalysis.' },
      { sign: 'Jaundice (yellow gums, eyes, ears)', description: 'Liver disease, hemolytic anemia, or bile duct obstruction.', action: 'See vet same day. Serious condition.' },
    ],
    moderate: [
      { sign: 'Limping or reluctance to jump', description: 'May indicate arthritis (very common), injury, or dental pain.', action: 'Check paw pads. See vet if persists more than a few days.' },
      { sign: 'Bad breath', description: 'Dental disease affects 70% of cats by age 3. Can cause kidney/heart issues.', action: 'Schedule dental cleaning. Brush teeth if possible.' },
      { sign: 'Mild diarrhea', description: 'May be dietary, parasites, or stress.', action: 'Monitor 24h. Ensure hydration. See vet if persists.' },
      { sign: 'Increased vocalization', description: 'May indicate hyperthyroidism, cognitive dysfunction (senior), or pain.', action: 'See vet if persistent, especially in older cats.' },
      { sign: 'Overgrooming or hair loss', description: 'Allergies, parasites, or stress (psychogenic alopecia).', action: 'Check for fleas. See vet if skin is irritated or hair loss is patchy.' },
    ],
    subtle: [
      { sign: 'Sleeping in different positions (hunched)', description: 'Hunched posture may indicate abdominal pain.', action: 'Watch for other signs. See vet if persistent.' },
      { sign: 'Less grooming than usual', description: 'Arthritis, obesity, or illness can make grooming difficult.', action: 'Help with brushing. See vet if combined with other changes.' },
      { sign: 'Changes in litter box habits', description: 'Going outside box may indicate UTI, arthritis, or stress.', action: 'Clean box daily. Consider arthritis if jumping in/out is difficult.' },
      { sign: 'Third eyelid showing', description: 'May indicate illness, dehydration, or parasite (worm) migration.', action: 'See vet if persists more than a day or with other symptoms.' },
      { sign: 'Changes in purr', description: 'A lower-pitched or strained purr may indicate pain.', action: 'Cats purr to self-soothe when in pain. Monitor for other signs.' },
    ],
  },
  bird: {
    critical: [
      { sign: 'Sitting at bottom of cage', description: 'Bird is too weak to perch - indicates severe illness.', action: 'EMERGENCY - See avian vet immediately. Birds hide illness until critical.' },
      { sign: 'Unable to breathe or gasping', description: 'Respiratory emergency - may be from Teflon fumes, infection, or airway blockage.', action: 'EMERGENCY - Remove from any fumes, go to avian vet NOW.' },
      { sign: 'Seizures or loss of balance', description: 'Neurological emergency - may be heavy metal toxicity, infection, or trauma.', action: 'EMERGENCY - Go to avian vet immediately.' },
      { sign: 'Blood feather broken and won\'t stop bleeding', description: 'Can be life-threatening in small birds - significant blood loss.', action: 'Apply pressure, use cornstarch/flour. If not stopping, emergency vet.' },
      { sign: 'Not eating for 12+ hours', description: 'Birds have fast metabolisms - cannot go long without food.', action: 'EMERGENCY - Birds deteriorate rapidly. See avian vet same day.' },
    ],
    serious: [
      { sign: 'Fluffed feathers for extended periods', description: 'Birds fluff to conserve heat when ill.', action: 'See avian vet same day. Increase ambient temperature slightly.' },
      { sign: 'Tail bobbing with each breath', description: 'Respiratory distress - using tail muscles to breathe.', action: 'See avian vet same day. Serious respiratory issue.' },
      { sign: 'Swelling or discharge from eyes/nose', description: 'Respiratory infection or sinusitis.', action: 'See avian vet within 24h. Infections progress quickly.' },
      { sign: 'Significant change in droppings', description: 'Color/consistency changes can indicate illness.', action: 'Collect sample. See avian vet if persists 24h.' },
      { sign: 'Loss of voice or change in vocalization', description: 'May indicate respiratory infection or syringeal issue.', action: 'See avian vet within few days.' },
    ],
    moderate: [
      { sign: 'Feather plucking (new)', description: 'May be behavioral, nutritional, parasites, or infection.', action: 'Check for mites. Ensure proper diet. See avian vet if persists.' },
      { sign: 'Overgrown beak or nails', description: 'May indicate liver disease or lack of grooming opportunities.', action: 'Provide grooming perches. See avian vet for trim and evaluation.' },
      { sign: 'Decreased activity', description: 'Birds are active - lethargy indicates illness.', action: 'Monitor closely for other symptoms. See vet if persists.' },
      { sign: 'Sleeping more than usual', description: 'May indicate illness or insufficient sleep at night.', action: 'Ensure 12h uninterrupted darkness. See vet if persists.' },
    ],
    subtle: [
      { sign: 'Spending more time on one perch', description: 'May indicate weakness, foot problems, or illness.', action: 'Check feet for sores. Monitor for other signs.' },
      { sign: 'Eating less but not refusing food', description: 'Early illness sign - birds mask symptoms.', action: 'Weigh daily. See avian vet if weight drops or persists.' },
      { sign: 'Change in posture (lower on perch)', description: 'May indicate weakness or respiratory issue.', action: 'Monitor closely. See vet if combined with fluffing.' },
      { sign: 'Less preening', description: 'May indicate illness, arthritis, or discomfort.', action: 'Check feather condition. See vet if persistent.' },
      { sign: 'Irritability or aggression change', description: 'Pain or hormonal changes can cause behavior shifts.', action: 'Evaluate for other symptoms. May be breeding season.' },
    ],
  },
  fish: {
    critical: [
      { sign: 'Gasping at surface constantly', description: 'Water quality emergency - likely ammonia or nitrite spike, or low oxygen.', action: 'Test water immediately. Do 25-30% water change with dechlorinator. Add air stone.' },
      { sign: 'Lying on side at bottom', description: 'Swim bladder issue, severe illness, or water quality.', action: 'Test water. Isolate if needed. May be end-stage illness.' },
      { sign: 'Rapid gill movement', description: 'Gill irritation from ammonia, parasites, or low oxygen.', action: 'Test ammonia immediately. Do water change. Check for parasites.' },
    ],
    serious: [
      { sign: 'White spots like salt grains on body/fins', description: 'Ich (Ichthyophthirius) - common but serious parasite.', action: 'Treat with ich medication. Raise temp gradually to 82°F. Treat entire tank.' },
      { sign: 'Red streaks or inflamed gills', description: 'Ammonia burns or bacterial infection.', action: 'Test ammonia. Do water change. May need antibiotic treatment.' },
      { sign: 'Pineconing scales (scales sticking out)', description: 'Dropsy - internal bacterial infection. Often fatal.', action: 'Isolate immediately. Treat with antibiotics. Often terminal.' },
      { sign: 'Pop-eye (one or both eyes bulging)', description: 'Bacterial infection, injury, or water quality issue.', action: 'Test water. Treat with antibiotics if bacterial.' },
      { sign: 'Bloated/swollen abdomen', description: 'May be dropsy, internal parasites, or constipation.', action: 'Test water. Try pea for constipation. If scales pinecone, treat dropsy.' },
    ],
    moderate: [
      { sign: 'Clamped fins (fins held tight)', description: 'Stress, poor water, or early disease sign.', action: 'Test water parameters. Check for other symptoms.' },
      { sign: 'Loss of color or fading', description: 'Stress, poor diet, or illness.', action: 'Check water quality. Vary diet. Monitor for other symptoms.' },
      { sign: 'Rubbing against objects ("flashing")', description: 'External parasites or skin irritation.', action: 'Check for visible parasites. Test water. May need parasite treatment.' },
      { sign: 'Reduced appetite', description: 'Can indicate illness, water issues, or stress.', action: 'Test water. Try varied foods. Monitor closely.' },
    ],
    subtle: [
      { sign: 'Hiding more than usual', description: 'May indicate illness, bullying, or stress.', action: 'Check for aggression. Test water. Provide hiding spots.' },
      { sign: 'Swimming erratically', description: 'May be external parasite, water issue, or swim bladder.', action: 'Test water. Observe for other signs.' },
      { sign: 'Fraying fins', description: 'Fin rot (bacterial) or physical damage.', action: 'Test water. Clean water helps healing. May need antibiotic.' },
      { sign: 'Stringy white poop', description: 'Internal parasites or poor diet.', action: 'Improve diet. Consider anti-parasitic food.' },
    ],
  },
  reptile: {
    critical: [
      { sign: 'Not eating AND losing weight rapidly', description: 'Reptiles can go long without food but weight loss is concerning.', action: 'Check temperature gradient and UVB. See exotic vet if persists/worsens.' },
      { sign: 'Wheezing, bubbles from nose/mouth', description: 'Respiratory infection - common from incorrect temperatures.', action: 'EMERGENCY for some species - Check temps immediately. See exotic vet.' },
      { sign: 'Paralysis or inability to move normally', description: 'May indicate MBD (metabolic bone disease) from lack of UVB, or spinal injury.', action: 'Check UVB bulb. See exotic vet immediately.' },
      { sign: 'Prolapse (tissue protruding from vent)', description: 'Intestinal or hemipene prolapse - life threatening.', action: 'EMERGENCY - Keep moist with saline. See exotic vet immediately.' },
    ],
    serious: [
      { sign: 'Mouth rot (cheesy discharge, red gums)', description: 'Infectious stomatitis - bacterial infection of mouth.', action: 'See exotic vet for antibiotics. May be stress or immune related.' },
      { sign: 'Eye swelling or discharge', description: 'Infection, vitamin A deficiency, or foreign body.', action: 'See exotic vet. May need antibiotic eye drops.' },
      { sign: 'Soft or deformed shell (turtles/tortoises)', description: 'Metabolic bone disease from lack of UVB/calcium.', action: 'Check UVB and calcium supplementation. See exotic vet.' },
      { sign: 'Not eating for extended period (varies by species)', description: 'Snakes: may be normal. Lizards/turtles: concerning after 2 weeks.', action: 'Check all husbandry parameters. See exotic vet if weight loss.' },
    ],
    moderate: [
      { sign: 'Incomplete shed (stuck skin)', description: 'Low humidity causing retained shed.', action: 'Increase humidity. Provide soaking dish. Never pull stuck shed.' },
      { sign: 'Dull eyes before shed', description: 'Normal pre-shed sign (blue phase).', action: 'Increase humidity. Handle less during this time.' },
      { sign: 'Reduced activity or appetite seasonally', description: 'May be brumation (reptile hibernation).', action: 'Normal in some species. Ensure gradual temperature changes.' },
      { sign: 'Minor scratches or cuts', description: 'Can become infected in reptiles.', action: 'Clean wound. Apply diluted betadine. Monitor for infection.' },
    ],
    subtle: [
      { sign: 'Spending all time in hide', description: 'May be normal for some species, or indicate stress/illness.', action: 'Check temperature gradient. Monitor for other signs.' },
      { sign: 'Less basking than usual', description: 'May indicate illness or incorrect temperatures.', action: 'Verify basking temp with digital thermometer. Check for other signs.' },
      { sign: 'Changes in feces consistency', description: 'May indicate parasites or diet issues.', action: 'Bring fecal sample to exotic vet for parasite check.' },
      { sign: 'Rubbing nose on enclosure', description: 'Can cause rostral abrasions from stress or trying to escape.', action: 'Check enclosure size. Add visual barriers if stressed.' },
    ],
  },
  small_mammal: {
    critical: [
      { sign: 'Not eating or pooping for 12+ hours (rabbits/guinea pigs)', description: 'GI stasis - life threatening emergency. Gut stops moving.', action: 'EMERGENCY - Go to exotic vet immediately. Syringe feed Critical Care if available.' },
      { sign: 'Bloat with pain (hunched, grinding teeth)', description: 'Gas buildup in GI tract - common and deadly in rabbits.', action: 'EMERGENCY - See exotic vet immediately. Can be fatal within hours.' },
      { sign: 'Difficulty breathing or blue gums', description: 'Respiratory infection or heart issue.', action: 'EMERGENCY - Small mammals deteriorate rapidly. See exotic vet now.' },
      { sign: 'Seizures', description: 'May be heat stroke, poisoning, or neurological issue.', action: 'EMERGENCY - Keep cool if heat stroke. See exotic vet immediately.' },
      { sign: 'Head tilt with rolling/loss of balance', description: 'Ear infection or neurological parasite (E. cuniculi in rabbits).', action: 'EMERGENCY - See exotic vet same day. Can be treated if caught early.' },
    ],
    serious: [
      { sign: 'Teeth grinding (bruxism)', description: 'Pain signal in rabbits and guinea pigs.', action: 'See exotic vet same day. Usually indicates significant pain.' },
      { sign: 'Loud gut sounds or none at all', description: 'Gas or GI stasis in herbivores.', action: 'Monitor closely. If not eating, see vet same day.' },
      { sign: 'Wet chin or drooling', description: 'Dental disease - cannot grind food properly.', action: 'See exotic vet for dental exam and possible trim.' },
      { sign: 'Bleeding from anywhere', description: 'Small mammals have small blood volume.', action: 'Apply pressure. See exotic vet same day.' },
      { sign: 'Loss of use of hind legs', description: 'May be spinal injury, E. cuniculi, or stroke.', action: 'See exotic vet same day. May be treatable.' },
    ],
    moderate: [
      { sign: 'Sneezing or nasal discharge', description: 'Respiratory infection or upper respiratory issue.', action: 'Monitor. See exotic vet if persists or worsens.' },
      { sign: 'Hair loss or excessive scratching', description: 'Mites, lice, fungal (ringworm), or allergies.', action: 'See exotic vet for diagnosis. contagious to other pets.' },
      { sign: 'Overgrown teeth', description: 'Malocclusion - common in rabbits, guinea pigs, hamsters.', action: 'Need dental trim by exotic vet. Provide hay/chew toys.' },
      { sign: 'Lethargy or decreased activity', description: 'Non-specific illness sign.', action: 'Monitor for other symptoms. See vet if persists 24h.' },
      { sign: 'Diarrhea', description: 'Can be serious in small mammals - dehydration risk.', action: 'Ensure hydration. See vet if persists or with other symptoms.' },
    ],
    subtle: [
      { sign: 'Decreased appetite (eating less but still eating)', description: 'Early sign of dental disease, illness, or stress.', action: 'Monitor closely. Weigh daily. See vet if progressive.' },
      { sign: 'Changes in fecal output (smaller/fewer poops)', description: 'Early GI stasis warning in rabbits/guinea pigs.', action: 'Monitor. Increase hay. See vet if continues.' },
      { sign: 'Hunched posture', description: 'Pain or illness.', action: 'Check for other signs. See vet if persistent.' },
      { sign: 'Third eyelid showing', description: 'Pain, dehydration, or illness.', action: 'Monitor for other symptoms. See vet if persistent.' },
      { sign: 'Picking up food then dropping it', description: 'Dental pain - mouth hurts when chewing.', action: 'See exotic vet for dental exam.' },
    ],
  },
  spider: {
    critical: [
      { sign: 'Shriveled abdomen', description: 'Severe dehydration - can be fatal quickly.', action: 'Provide water dish immediately. Mist enclosure. May be dying.' },
      { sign: 'Leaking hemolymph (CLEAR fluid, not blood)', description: ' traumatic injury - tarantulas have open circulatory system.', action: 'Keep calm, minimize movement. Apply cornstarch to wound. May be fatal.' },
      { sign: 'Stuck in molt ("molt death")', description: 'Old exoskeleton stuck to new one - often fatal.', action: 'Increase humidity. Do NOT try to pull. Can try gently with wet paintbrush. Sometimes recoverable.' },
    ],
    serious: [
      { sign: 'Curled under in "death curl"', description: 'May be dying or severe dehydration.', action: 'Check water, humidity. May be natural end of life if old.' },
      { sign: 'Not eating for extended period BEFORE molt', description: 'Normal pre-molt behavior.', action: 'Wait. May not eat for weeks before molting. Do NOT disturb.' },
      { sign: 'Black spot on abdomen (NOT dorsal patch)', description: 'May be necrosis or infection.', action: 'If spreading, may need vet. Many spiders cannot be treated.' },
    ],
    moderate: [
      { sign: 'Bald patch on abdomen', description: 'Normal - tarantulas kick urticating hairs when stressed.', action: 'Hairs will regrow with next molt. Just shedding stress.' },
      { sign: 'Not eating (but not in premolt)', description: 'May be too cold, stressed, or full.', action: 'Check temperature. Remove uneaten prey after 24h. Try again later.' },
      { sign: 'Less active than usual', description: 'May be preparing to molt or seasonal.', action: 'Check temperature and humidity. Normal if premolt.' },
    ],
    subtle: [
      { sign: 'Dull coloration', description: 'Often indicates approaching molt.', action: 'Increase humidity. Do not disturb. Wait.' },
      { sign: 'Spinning more web than usual', description: 'May be preparing to molt or making retreat.', action: 'Normal behavior. Monitor for other signs.' },
      { sign: 'Refusing specific prey items', description: 'May have preferences or prey is too large.', action: 'Try different prey size or species.' },
      { sign: 'Staying in hide more', description: 'May be normal for species or premolt.', action: 'Ensure temperature gradient. Some species are reclusive.' },
    ],
  },
}

// =============================================================================
// FEEDING & NUTRITION FACTS BY SPECIES
// =============================================================================

export const FEEDING_FACTS: Record<string, {
  basics: string[];
  idealWeight: string;
  foodsToAvoid: string;
  feedingSchedule: string;
  hydration: string;
  nutritionTips: string[];
}> = {
  dog: {
    basics: [
      'Adult dogs should eat approximately 2-3% of their ideal body weight daily (split into 2 meals)',
      'Puppies need 5-8% of body weight daily (split into 3-4 meals for small breeds)',
      'High-quality protein should be the first ingredient in commercial food',
      'Look for AAFCO statement on food bags confirming complete nutrition',
      'Grain-free is NOT inherently better - FDA investigating link to heart disease (DCM) in some grain-free diets',
      'Wet food provides hydration, dry food is convenient - many owners mix both',
    ],
    idealWeight: 'You should be able to feel ribs easily with light pressure but not see them. Visible ribs = underweight. Cannot feel ribs = overweight. Waist should be visible from above when at ideal weight.',
    foodsToAvoid: 'CHOCOLATE (theobromine - toxic), GRAPES/RAISINS (kidney failure), XYLITOL (artificial sweetener - causes hypoglycemia and liver failure), ONIONS/GARLIC (destroys red blood cells), AVOCADO (persin toxic), MACADAMIA NUTS, ALCOHOL, CAFFEINE, COOKED BONES (splinter), RAW DOUGH (yeast fermentation), BATTERED/FRIED FOODS (pancreatitis risk)',
    feedingSchedule: 'Puppies under 6 months: 3-4 meals/day. Adults: 2 meals/day. Seniors: 2 smaller meals. Large/deep-chested breeds: Split into 2+ meals to reduce bloat risk. Wait 30 min before/after eating for vigorous exercise.',
    hydration: 'Fresh water should always be available. Average dog drinks 30-60ml per kg body weight daily. Increased thirst can indicate diabetes, kidney disease, or Cushing\'s. Decreased thirst with dry food may need encouragement.',
    nutritionTips: [
      'Rotate protein sources to identify allergies and provide variety',
      'Fish oil (omega-3) benefits coat, joints, and brain - especially for seniors',
      'Probiotics help during antibiotic courses and for digestive issues',
      'Joint supplements (glucosamine/chondroitin) beneficial for large breeds and seniors',
      'Avoid overfeeding - obesity is #1 health problem in pet dogs, shortens lifespan',
      'Use measuring cups, not "scoops" - portion control prevents obesity',
    ],
  },
  cat: {
    basics: [
      'Obligate carnivores - REQUIRE meat to survive (unlike dogs)',
      'Need HIGH protein (30-45% of diet) and moderate fat, LOW carbs',
      'Cats cannot synthesize taurine - must get from meat sources',
      'Wet food is strongly recommended - cats have low thirst drive and are prone to kidney disease',
      'Dry food alone is linked to obesity, diabetes, and urinary issues',
      'Kittens need kitten food until 12 months (growth formula)',
    ],
    idealWeight: 'Average domestic cat: 8-12 lbs. Feel ribs with gentle pressure - should feel like back of hand. Visible waist from above. No sagging belly (primordial pouch is normal skin fold).',
    foodsToAvoid: 'LILIES (ALL parts deadly - kidney failure), CHOCOLATE, GRAPES/RAISINS, ONIONS/GARLIC, XYLITITOL, RAW DOUGH, ALCOHOL, CAFFEINE, DAIRY (most cats are lactose intolerant), RAW FISH (thiamine deficiency), DOG FOOD (lacks taurine)',
    feedingSchedule: 'Adults: 2-3 small meals/day. Avoid free-feeding dry food (leads to obesity). Kittens: 3-4 meals/day. Senior cats: May need more frequent small meals.',
    hydration: 'CRITICAL - cats originated from desert, have low thirst drive. Wet food provides most hydration. Water fountains encourage drinking. Multiple water sources around home. Daily water intake: ~60ml/kg body weight.',
    nutritionTips: [
      'Canned/wet food should be primary diet for urinary and kidney health',
      'Multiple small meals mimic natural hunting behavior',
      'Food puzzles slow eating and provide mental enrichment',
      'Avoid fish-only diets (mercury, urinary crystals)',
      'Senior cats need highly digestible protein',
      'Obesity is dangerous - hepatic lipidosis risk if cat stops eating while fat',
    ],
  },
  bird: {
    basics: [
      'Species-specific diets vary significantly - research your species',
      'Seed-only diets are MALNUTRITION - deficient in vitamins, minerals, and protein',
      'Pellets should be 50-70% of diet for most parrots',
      'Fresh vegetables daily (dark leafy greens, carrots, sweet potato)',
      'Limited fruit (natural sugars) - no more than 10% of diet',
      'Cooked grains (quinoa, brown rice, whole grain pasta) can be offered',
    ],
    idealWeight: 'Species-dependent. Most birds should have a visible keel (breastbone) with muscle on either side - not prominent bone (underweight) or buried in fat (overweight). Weigh weekly using gram scale.',
    foodsToAvoid: 'AVOCADO (deadly), CHOCOLATE, CAFFEINE, ALCOHOL, ONIONS, GARLLIC, RAW BEANS, RHUBARB, APPLE SEEDS (cyanide), FRUIT PITS (cyanide), HIGH-SALT FOODS, XYLITOL, MUSHROOMS. Teflon/non-stick cookware fumes when overheated can kill birds instantly.',
    feedingSchedule: 'Fresh food twice daily. Remove wet food after 2-4 hours to prevent spoilage. Pellets/nuts can stay. Most birds eat actively in morning and evening.',
    hydration: 'Fresh water changed at least twice daily (birds foul water quickly). Never add vitamins to water (bacterial growth). Some birds prefer drinking from a dish, others from water bottle.',
    nutritionTips: [
      'African Greys need extra calcium (prone to deficiency)',
      'Lories/lorikeets need special nectar diet (very messy)',
      'Eclectus need more vitamin A (sweet potato, carrots)',
      'All parrots need foraging opportunities - not just a bowl',
      'Sprouted seeds/pulses are more nutritious than dry seeds',
      'Never feed dog/cat food (bacteria, inappropriate nutrients)',
    ],
  },
  fish: {
    basics: [
      'Overfeeding is the #1 mistake - fish stomachs are tiny',
      'Feed only what fish can consume in 2-3 minutes, twice daily',
      'Varied diet is healthier than single food source',
      'Research species needs - herbivores, carnivores, omnivores differ',
      'Soak dry food before feeding prevents digestive issues',
      'Fast fish 1 day per week mimics natural feeding patterns',
    ],
    idealWeight: 'Healthy fish are active, have full but not bloated bodies, clear eyes, intact fins, and eat readily. Body should be streamlined for species, not emaciated or pineconing.',
    foodsToAvoid: 'Never feed bread, human processed foods, or food not formulated for aquatic life. Expired fish food can be deadly. Remove uneaten food after feeding to prevent ammonia spike.',
    feedingSchedule: 'Most tropical fish: 1-2 small feedings daily. Goldfish/cold water: Once daily (metabolism varies with temp). Predators/piscivores: May eat less frequently (every 2-3 days)',
    hydration: 'N/A - water quality is critical. Ammonia 0, nitrite 0, nitrate <20ppm, pH species-appropriate. Weekly 25% water changes with dechlorinator. Test weekly.',
    nutritionTips: [
      'Goldfish are herbivores/omnivores - need veggie matter',
      'Bettas are carnivores - need protein-rich foods',
      'Cichlids often need species-specific food',
      'Live/frozen foods (bloodworms, brine shrimp) as treats only',
      'Algae eaters need sinking wafers/algae tabs',
      'Feed catfish/corries after lights out (nocturnal)',
    ],
  },
  reptile: {
    basics: [
      'Species-specific diets are CRITICAL - herbivores vs carnivores vs omnivores',
      'Herbivores (iguanas, tortoises) need varied greens, NOT lettuce/fruit-heavy',
      'Carnivores (snakes) eat whole prey - frozen/thawed rodents, NOT live (injury risk)',
      'Insectivores need gut-loaded (well-fed) insects and calcium dusting',
      'Omnivores (bearded dragons, blue-tongue skinks) need both insects AND vegetables',
      'UVB lighting is ESSENTIAL for most reptiles for calcium absorption',
    ],
    idealWeight: 'Healthy weight depends on species. Body should be muscular, not bony. Tails in lizards should be thick at base (fat storage). Turtle shells should be firm, not soft.',
    foodsToAvoid: 'Varies by species. NEVER feed: fireflies/lightning bugs to reptiles (deadly), avocado, citrus to herbivores, iceberg lettuce (no nutrition), wild-caught insects (pesticides), pinky mice to insectivores (impaction risk, fatty)',
    feedingSchedule: 'Snakes: 7-14 days depending on size/species. Lizards: Daily (babies), every 2-3 days (adults). Turtles/tortoises: Daily (babies), 4-5x/week (adults)',
    hydration: 'Some reptiles drink from bowls, others from droplets. Provide clean water dish large enough to soak in if species-appropriate. Mist for humidity-dependent species.',
    nutritionTips: [
      'Insectivores: dust insects with calcium (with D3 if no UVB) and reptile multivitamin 1-2x weekly',
      'Bearded dragons: 70-80% insects as babies, 70-80% vegetables as adults',
      'Tortoises: 80% grass/weeds, 20% vegetables, minimal fruit',
      'Provide cuttlebone for tortoises/turtles (calcium source)',
      'Gut-load insects 24h before feeding (feed insects nutritious foods)',
      'Frozen rodents must be fully thawed before feeding (warm in bag in water)',
    ],
  },
  small_mammal: {
    basics: [
      'Rabbits/guinea pigs/chinchillas = HERBIVORES: Unlimited grass hay is 80%+ of diet',
      'Rats/mice/hamsters = OMNIVORES: High-quality pellets + vegetables + limited fruit + occasional protein',
      'Ferrets = CARNIVORES: High-protein, high-fat meat-based diet',
      'Hedgehogs = INSECTIVORES/OMNIVORES: High-quality cat food + insects',
      'Guinea pigs (like humans) CANNOT make vitamin C - MUST supplement daily',
      'Rabbits cannot vomit - what goes in must come out',
    ],
    idealWeight: 'Varies by species. Rabbits should have visible waist. Hamster bellies should not drag. Spine should not be prominent. Feel ribs with gentle pressure.',
    foodsToAvoid: 'ALFALFA HAY for adults (too much calcium), iceberg lettuce (no nutrition, diarrhea), potatoes/starchy foods, chocolate, avocado, onions, fruit seeds/pits, rhubarb, sugary treats, seed mixes (selective feeding, choking hazard), cedar/pine bedding (respiratory toxins)',
    feedingSchedule: 'Rabbits/guinea pigs: Hay always available, pellets 2x daily, fresh veggies daily. Rats/mice/hamsters: Once daily (evening for nocturnal species). Ferrets: Multiple small meals or free-feed high-quality kibble. Chinchillas: Once daily measured pellets, hay always available.',
    hydration: 'Fresh water daily. Water bottles preferred for many species (clean nozzle weekly). Heavy ceramic bowls for species that tip. Guinea pigs need extra hydration from veggies.',
    nutritionTips: [
      'Hay is CRITICAL for rabbits/guinea pigs/chinchillas - wearing down constantly growing teeth',
      'Introduce new vegetables gradually to prevent GI upset',
      'Rabbits produce cecotropes (night feces) which they eat - this is NORMAL',
      'Guinea pig vitamin C: 25-50mg daily, can be in water (changes daily) or fed directly',
      'Ferrets require 30-40% protein, 18-30% fat - kitten food works in emergencies',
      'Obesity is common in small mammals - measure pellets, limit treats',
    ],
  },
  spider: {
    basics: [
      'Tarantulas are carnivores - eat live prey (insects, occasionally small vertebrates for large species)',
      'Feed 2-3 appropriately-sized prey items weekly (size of abdomen or smaller)',
      'Do NOT feed during premolt (spider will refuse) or during molt',
      'Remove uneaten prey within 24 hours (crickets can injure molting spiders)',
      'Jumping spiders need smaller prey - fruit flies, pinhead crickets',
      'Scorpions eat similar diet to tarantulas',
    ],
    idealWeight: 'Abdomen should be plump but not overly distended. A very shriveled abdomen indicates dehydration or starvation. Molting spiders will have smaller abdomen.',
    foodsToAvoid: 'Never feed wild-caught insects (pesticides, parasites). Never feed vertebrates that can fight back (mice can severely injure spiders). Do not feed during molt. Avoid mealworms/superworms for many species (can burrow and harm spider).',
    feedingSchedule: 'Spiderlings (slings): feed every 2-3 days. Juveniles: feed every 4-7 days. Adults: feed every 7-14 days. Many spiders can go weeks without food.',
    hydration: 'Always provide clean water dish (shallow for small species). Mist enclosure for species requiring higher humidity. Tarantulas get much hydration from prey but still need water source.',
    nutritionTips: [
      'Gut-load prey insects before feeding (feed nutritious foods to insects)',
      'Variety in prey is beneficial: crickets, dubia roaches, mealworms, hornworms',
      'Do NOT handle prey with bare hands (crickets can bite)',
      'Some arboreal species prefer flying prey (houseflies for mantids)',
      'Fasting for weeks is often normal before molt - do NOT panic',
      'Spiderlings often need smaller prey than adults - fruit flies, pinhead crickets',
    ],
  },
}

// =============================================================================
// ENRICHMENT & PROPER CARE BY SPECIES
// =============================================================================

export const ENRICHMENT_CARE: Record<string, {
  dailyNeeds: string[];
  environment: string[];
  socialNeeds: string;
  grooming: string;
  exerciseRequirements: string;
  mentalStimulation: string[];
  seasonalConsiderations: string[];
}> = {
  dog: {
    dailyNeeds: [
      'At least 2 meals per day (puppies need more)',
      '30-90 minutes of exercise (breed-dependent)',
      'Fresh water available at all times',
      'Potty breaks every 6-8 hours (more for puppies/seniors)',
      'Social interaction and mental stimulation',
      'Basic training reinforcement (5-10 minutes)',
    ],
    environment: [
      'Temperature range: Most dogs comfortable 60-75°F',
      'Brachycephalic breeds (pugs, bulldogs) struggle above 70°F',
      'Arctic breeds (huskies, malamutes) struggle above 70°F - need AC',
      'Short-coated breeds need sweaters below 45°F',
      'Safe, enclosed area for off-leash time if possible',
      'Comfortable bed - orthopedic for seniors/large breeds',
    ],
    socialNeeds: 'Dogs are pack animals and need companionship. Should not be left alone more than 6-8 hours. Single dogs need significant human interaction. Consider doggie daycare or walker for working owners.',
    grooming: 'Brush 2-3x weekly (daily for long coats). Bathe every 4-8 weeks or when dirty. Trim nails every 2-4 weeks. Brush teeth 3x weekly minimum. Clean ears weekly (especially for floppy-eared breeds). Check for fleas/ticks after outdoor time.',
    exerciseRequirements: 'Varies drastically. High-energy breeds (border collies, huskies, Malinois) need 2+ hours daily. Medium-energy breeds (labs, goldens) need 60-90 minutes. Low-energy breeds (pugs, bulldogs) need 30-60 minutes gentle exercise. Mental exercise is equally important.',
    mentalStimulation: [
      'Puzzle toys (Kong, Nina Ottosson puzzles)',
      'Sniff walks - let them explore smells',
      'Hide treats around house/yard',
      'Rotate toys weekly to prevent boredom',
      'Training sessions (mental exercise)',
      'Chew toys for stress relief and dental health',
      'Playdates with other vaccinated dogs',
    ],
    seasonalConsiderations: [
      'Summer: Walk early morning/late evening to avoid heat stroke. Check pavement with hand - if too hot for you, too hot for paws. Ensure water access.',
      'Winter: Protect paws from salt/ice with booties or balm. Short-haired dogs need coats below 45°F. Wipe paws after walks.',
      'Spring: Check for ticks after outdoor time. Start heartworm/flea prevention if seasonal.',
      'Fall: Shedding increases - brush more frequently. Watch for mushrooms (some toxic).',
    ],
  },
  cat: {
    dailyNeeds: [
      '2-3 small meals (wet food recommended)',
      'Fresh water (fountain encourages drinking)',
      'Clean litter box (scoop daily, full clean weekly)',
      'Play sessions (15-20 minutes, 2x daily)',
      'Mental stimulation and environmental enrichment',
      'Safe elevated spaces for rest',
    ],
    environment: [
      'Indoor-only cats live 12-20 years, outdoor cats average 2-5 years',
      'Vertical space is critical: cat trees, shelves, perches',
      'Temperature: Most comfortable 68-78°F',
      'Multiple litter boxes (rule: # of cats + 1)',
      'Scratching posts in high-traffic areas',
      'Hidey-holes and cardboard boxes for security',
    ],
    socialNeeds: 'Cats are often more independent but still need daily interaction. Some breeds (Siamese, Bengals) are very social. Single cats can do well with sufficient human time. Most cats prefer routine and predictability.',
    grooming: 'Brush 2-3x weekly (daily for long-haired cats). Most cats self-groom. Bathe rarely if ever. Trim nails every 2-3 weeks. Check ears weekly. Watch for hairballs - regular brushing helps.',
    exerciseRequirements: 'Indoor cats need 20-30 minutes of active play daily (laser pointers, feather wands, chasing toys). Outdoor access (supervised/catio) provides natural exercise. Vertical climbing opportunities.',
    mentalStimulation: [
      'Rotating toy selection (put some away, swap weekly)',
      'Food puzzles and treat balls',
      'Cardboard boxes (always a hit)',
      'Window perches for bird-watching (cat TV)',
      'Cat grass for safe chewing',
      'Clicker training (cats CAN learn tricks)',
      'Hide treats to "hunt"',
    ],
    seasonalConsiderations: [
      'All seasons: Indoor cats are protected from season-specific hazards',
      'Shedding increases spring/fall - brush more',
      'Winter: Provide warm sleeping spots, heated beds for seniors',
      'Summer: Ensure adequate ventilation and water access',
      'Holiday hazards: Christmas trees, ornaments, ribbon (dangerous if eaten)',
    ],
  },
  bird: {
    dailyNeeds: [
      'Fresh food and water twice daily',
      'At least 12 hours of darkness/uninterrupted sleep',
      'Out-of-cage time (minimum 2-4 hours for most parrots)',
      'Social interaction (birds are flock animals)',
      'Mental stimulation and foraging opportunities',
      'Clean cage environment (spot clean daily)',
    ],
    environment: [
      'Temperature: Most species 65-80°F, avoid drafts',
      'Humidity: 40-60% for most species',
      'NO TEFLON/NON-STICK COOKWARE - fumes are instantly fatal',
      'NO SCENTED CANDLES, AIR FRESHENERS, or SMOKE',
      'Full-spectrum lighting (UVA/UVB beneficial)',
      'Cage size: Largest you can afford, must spread wings fully',
    ],
    socialNeeds: 'Parrots are flock animals and NEED social interaction. Single birds bond strongly with owners. Many species (cockatoos, greys) become feather pluckers if isolated. Consider pairs for social species.',
    grooming: 'Provide shallow bathing dish or mist daily (most birds love it). Trim nails if overgrown (avian vet recommended). Never trim blood feathers (active growing feathers). Beak trims only if overgrown (avain vet).',
    exerciseRequirements: 'Flighted birds need free flight time. Even clipped birds need out-of-cage time for climbing and movement. Wing exercises during out-of-cage time. Larger birds need more space.',
    mentalStimulation: [
      'Foraging toys - make them work for food',
      'Shreddable toys (wood, paper, cardboard)',
      'Rotate toys weekly to prevent boredom',
      'Training sessions (step up, target, tricks)',
      'Social interaction and talking',
      'Different textures and materials to explore',
      'Mirrors (some birds love them)',
    ],
    seasonalConsiderations: [
      'Winter: May need additional heating - no drafts',
      'Light cycles: 12-14 hours light, 10-12 hours dark',
      'Breeding season: Some birds become hormonal/aggressive',
      'Humidity can drop in winter - increase misting',
      'Natural daylight changes can affect behavior',
    ],
  },
  fish: {
    dailyNeeds: [
      'Feed 1-2 times (only what is eaten in 2-3 minutes)',
      'Check temperature and equipment functioning',
      'Observe for any signs of illness or aggression',
      'Remove any dead fish/plants immediately',
      'Test water parameters weekly (or more for new tanks)',
    ],
    environment: [
      'Properly cycled tank (ammonia 0, nitrite 0, nitrate <20ppm)',
      'Temperature stable and species-appropriate',
      'pH matched to species needs',
      'Filtration appropriate for tank size',
      'Aeration for most species',
      'Hiding places and plants (live or silk)',
    ],
    socialNeeds: 'Schooling fish need groups (6+). Some species are solitary (bettas, many cichlids). Research compatibility before mixing species. Observe for bullying.',
    grooming: 'Fish do not require grooming. Clean algae from glass as needed. Trim dead plant matter.',
    exerciseRequirements: 'Swimming space appropriate to species. Tank size determines exercise. Active swimmers need longer tanks (danios, barbs). Some species jump - tight-fitting lid required.',
    mentalStimulation: [
      'Varied environment with plants, driftwood, rocks',
      'Current for river species',
      'Hiding places reduce stress',
      'Tankmates (compatible species)',
      'Varied diet',
      'Some fish respond to mirrors (bettas)',
    ],
    seasonalConsiderations: [
      'Temperature changes can affect metabolism',
      'Algae growth increases in spring/summer (more light)',
      'Some species breed seasonally',
      'Power outages: battery-powered air pumps helpful',
      'Monitor for temp fluctuations',
    ],
  },
  reptile: {
    dailyNeeds: [
      'Fresh water dish',
      'Check temperature gradient (hot side, cool side)',
      'Check UVB bulb is functioning',
      'Spot clean enclosure',
      'Feed according to species schedule',
      'Observe for any health or behavior changes',
    ],
    environment: [
      'Temperature GRADIENT (hot side/cool side) is CRITICAL',
      'UVB lighting for most species (replaced every 6-12 months)',
      'Humidity matched to species (desert vs tropical)',
      'Appropriate substrate',
      'Hiding places (at least 2 - hot and cool side)',
      'Enclosure size appropriate to adult size',
    ],
    socialNeeds: 'Most reptiles are solitary and do NOT need companions. Some species (bearded dragons, certain geckos) may tolerate cohabitation. Many species should be housed alone. Handling requirements vary by species.',
    grooming: 'Reptiles do not require traditional grooming. Monitor sheds - increase humidity if incomplete. Check for retained shed on toes/tail. Soak for hydration if needed. Check for mites regularly.',
    exerciseRequirements: 'Varies. Large lizards/tortoises need space to roam. Snakes need space to stretch fully. Swimming species benefit from water features. Climbing species need vertical space.',
    mentalStimulation: [
      'Rearranging enclosure periodically',
      'Hiding food for hunting (for insectivores/carnivores)',
      'Different textures and surfaces',
      'Climbing branches for arboreal species',
      'Outdoor time in safe, supervised enclosure (weather dependent)',
      'Varied diet and feeding methods',
    ],
    seasonalConsiderations: [
      'Many species brumate (reptile hibernation) - reduced activity/appetite normal',
      'Temperature and humidity needs change',
      'Mating season may cause behavior changes',
      'UVB bulbs need replacement (output diminishes over time)',
      'Outdoor enclosures possible for some species in warm months',
    ],
  },
  small_mammal: {
    dailyNeeds: [
      'Unlimited fresh hay (for herbivores)',
      'Fresh water daily',
      'Pellets and fresh vegetables',
      'Spot clean cage',
      'Exercise time (free roam or wheel)',
      'Social interaction (most species are social)',
    ],
    environment: [
      'Cage size MATTERS - minimum sizes are truly minimums',
      'NEVER use cedar or pine bedding (respiratory toxins)',
      'Temperature: Most comfortable 65-75°F',
      'Chinchillas/rabbits are very heat sensitive',
      'Borrowing substrate for hamsters/guinea pigs',
      'Hiding places for security',
    ],
    socialNeeds: 'Guinea pigs, rats, mice, ferrets: HIGHLY SOCIAL - need same-species companions. Hamsters: SOLITARY - Syrians must live alone. Rabbits: Bonded pairs recommended. Check species requirements.',
    grooming: 'Rabbits/guinea pigs: brush weekly (daily for long-haired). Chinchillas: dust baths 2-3x weekly, NEVER water. Hamsters/rats/mice: self-groom. Trim nails monthly if needed. Check teeth regularly.',
    exerciseRequirements: 'Rabbits: 4+ hours free roam daily. Guinea pigs: 1+ hour floor time daily. Hamsters: 8-inch+ wheel. Rats: free roam time + wheel. Ferrets: 4+ hours out of cage. All need space to move.',
    mentalStimulation: [
      'Chew toys (herbivores have continuously growing teeth)',
      'Tunnels and hideaways',
      'Foraging opportunities (hide food)',
      'Wheels for hamsters/rats (solid, no bars)',
      'Platforms and levels for climbing',
      'Cardboard tubes and boxes (cheap enrichment)',
    ],
    seasonalConsiderations: [
      'Winter: Ensure temperature stays warm enough for tropical species',
      'Summer: Chinchillas, rabbits suffer in heat over 75°F - need AC/cooling',
      'Shedding seasons: Increase brushing',
      'Light cycles may affect breeding behavior',
    ],
  },
  spider: {
    dailyNeeds: [
      'Fresh water in shallow dish',
      'Check humidity levels',
      'Remove any uneaten food',
      'Observe for molting signs',
      'Check temperature',
      'Minimal handling recommended',
    ],
    environment: [
      'Temperature: 70-85°F (species dependent)',
      'Humidity: 50-80% (species dependent)',
      'Enclosure size: Not too large for spiderlings',
      'Substrate depth (for burrowing species)',
      'Cork bark/hide (essential)',
      'Secure lid (tarantulas are escape artists)',
    ],
    socialNeeds: 'Spiders are SOLITARY and should be housed ALONE. No companionship needed or wanted. Some species are communal (rare) - research first. Handling is generally not recommended.',
    grooming: 'Spiders do not need grooming. They groom themselves. Do NOT assist in molting. Maintain proper humidity for healthy molts.',
    exerciseRequirements: 'Spiders exercise themselves. Provide appropriate climbing (arboreal species) or burrowing opportunities (terrestrial). Space to roam within enclosure.',
    mentalStimulation: [
      'Rearranging enclosure occasionally',
      'Varied prey items',
      'Appropriate substrate depth for burrowing species',
      'Climbing structures for arboreal species',
      'Retreat/hide availability',
    ],
    seasonalConsiderations: [
      'Temperature stable year-round (no extreme fluctuations)',
      'Humidity may need adjustment for dry winter air',
      'Some species may slow down seasonally',
      'Molting frequency may change with seasons',
    ],
  },
}

// =============================================================================
// SMALL THINGS TO WATCH FOR - SUBTLE WARNING SIGNS
// =============================================================================

export const SUBTLE_WARNING_SIGNS: Record<string, string[]> = {
  dog: [
    'Change in ear position (one ear down can indicate pain)',
    'Change in tail carriage (tucked more than usual = anxiety/pain)',
    'Excessive panting when it\'s not hot or after minimal exercise',
    'Change in sleeping location (avoiding usual spots)',
    'Unusual vocalizations (whining, yelping when touched)',
    'Reluctance to get up after resting',
    'Changes in greeting behavior (less enthusiastic)',
    'Seeking more alone time or more clingy than usual',
    'Changes in play style (less rough, avoiding certain games)',
    'Difficulty getting comfortable (circling, shifting positions)',
    'Changes in appetite (eating slower, leaving food)',
    'Increased aggression over resources (pain can cause irritability)',
  ],
  cat: [
    'Sitting in "meatloaf" position more often (hunched, paws tucked)',
    'Ears slightly back or rotated when not threatened',
    'Purring while seemingly not happy (cats purr to self-soothe pain)',
    'Hiding in unusual places (closets, under beds)',
    'Changes in vocalization pattern (more or less vocal)',
    'Grooming less (coat becomes dull, flaky, or matted)',
    'Changes in preferred sleeping locations',
    'Reluctance to jump up to usual spots',
    'Changes in pupil size (one larger than the other = emergency)',
    'Excessive drooling when approached (pain or nausea)',
    'Changes in gait (walking differently, not limping but "off")',
    'Straining in litter box without producing anything',
  ],
  bird: [
    'Spending more time on lower perches or cage floor',
    'Fluffed feathers for extended periods',
    'Decreased vocalization or changes in vocal patterns',
    'Changes in droppings (color, consistency, frequency)',
    'Decreased preening or over-preening one area',
    'Eating slower or dropping food',
    'Weight loss (weigh weekly on gram scale)',
    'Change in posture (lower on perch, hunched)',
    'Decreased interest in toys or interaction',
    'Feathers not fully sleek after preening',
    'Changes in breathing rate or effort',
  ],
  fish: [
    'Subtle color changes (fading, darkening)',
    'Spending time in different parts of tank',
    'Slight changes in swimming pattern',
    'Fin position (slightly clamped)',
    'Appetite changes (eating less enthusiastically)',
    'Positioning near water flow or surface',
    'Interactions with tankmates (hiding, being chased)',
    'Changes in breathing rate',
    'Subtle spots or marks appearing',
  ],
  reptile: [
    'Spending all time in hide or all time basking (imbalance)',
    'Subtle color changes (dull before shed, or abnormal)',
    'Changes in basking behavior',
    'Changes in defecation frequency or consistency',
    'Spending time in unusual locations in enclosure',
    'Appetite changes (refusing specific foods)',
    'Activity level changes (more lethargic or more active)',
    'Changes in shedding pattern or frequency',
    'Eyes appearing dull (pre-shed) or sunken (dehydration)',
  ],
  small_mammal: [
    'Changes in fecal output (size, shape, frequency)',
    'Subtle changes in eating speed or enthusiasm',
    'Changes in activity level at usual active times',
    'Posture changes (hunched, puffed up)',
    'Changes in teeth grinding (bruxism)',
    'Less interested in treats or favorite foods',
    'Changes in social behavior (hiding, isolation)',
    'Grooming changes (overgrooming spots, undergrooming)',
    'Changes in sleeping location or pattern',
    'Subtle weight loss (weigh weekly)',
    'Changes in breathing pattern or rate',
  ],
  spider: [
    'Abdomen size changes (shrinking over time)',
    'Changes in web production',
    'Refusing food for extended periods (check premolt)',
    'Color changes (dulling may indicate molt approach)',
    'Changes in typical behavior (more hiding, less active)',
    'Posture changes (legs tucked more)',
    'Changes in water consumption',
  ],
}

// =============================================================================
// SOURCES & ATTRIBUTION
// =============================================================================

export const KNOWLEDGE_BASE_SOURCES = {
  veterinary: [
    'American Veterinary Medical Association (AVMA) - avma.org',
    'American Society for the Prevention of Cruelty to Animals (ASPCA) - aspca.org',
    'Cornell University College of Veterinary Medicine - vet.cornell.edu',
    'VCA Animal Hospitals - vcahospitals.com',
    'Merck Veterinary Manual - merckvetmanual.com',
    'Veterinary Information Network (VIN) - vin.com',
  ],
  speciesSpecific: [
    'Association of Avian Veterinarians (AAV) - aav.org',
    'Association of Reptile and Amphibian Veterinarians (ARAV) - arav.org',
    'House Rabbit Society - rabbit.org',
    'Guinea Pig Cavy Savvy - guineapigcavysavvy.com',
    'The Rat Guide - ratguide.com',
    'FishBase - fishbase.org',
    'American Tarantula Society (ATS) - atshq.org',
  ],
  nutrition: [
    'World Small Animal Veterinary Association (WSAVA) - wsava.org',
    'Association of American Feed Control Officials (AAFCO)',
    'American College of Veterinary Nutrition (ACVN) - acvn.org',
    'Tufts University Cummings School of Veterinary Medicine - vet.tufts.edu',
  ],
  behavior: [
    'Karen Pryor Academy - karenpryoracademy.com',
    'American Veterinary Society of Animal Behavior (AVSAB) - avsab.org',
    'International Association of Animal Behavior Consultants (IAABC) - iaabc.org',
    'Certification Council for Professional Dog Trainers (CCPDT) - ccpdt.org',
  ],
  emergency: [
    'ASPCA Animal Poison Control - (888) 426-4435',
    'American Red Cross Pet First Aid - redcross.org/pet-first-aid',
    'RECOVER CPR Guidelines - acvecc-recover.org',
  ],
  disclaimer: 'This information is compiled from the above veterinary and scientific sources for educational purposes. It is not a substitute for professional veterinary advice. Always consult a licensed veterinarian for your pet\'s specific needs.',
}
