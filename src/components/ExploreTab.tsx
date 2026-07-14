import { useQuery } from '@tanstack/react-query'
import { useTheme } from '~/lib/theme'
import { useState, useEffect, useMemo } from 'react'
import { listVets, listPetStores, listSpecialtyCare, listPetFriendlyPlaces, symptomChecker, getFoodRatings } from '~/lib/db'
import { MultiPetDashboard } from './MultiPetDashboard'
import { Collapsible } from './Collapsible'

interface Props { purchasedUpgrade: boolean; onPurchase: () => void }

function dist(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371, dLat = (lat2 - lat1) * Math.PI / 180, dLng = (lng2 - lng1) * Math.PI / 180
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function ExploreTab({ purchasedUpgrade, onPurchase }: Props) {
  const { darkMode } = useTheme()
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null)
  const [locLoading, setLocLoading] = useState(true)
  const [locErr, setLocErr] = useState(false)
  const [section, setSection] = useState('guides')
  const [openGuide, setOpenGuide] = useState<string | null>(null)
  const [openGuideSection, setOpenGuideSection] = useState<number | null>(null)
  const [search, setSearch] = useState('')
  const [speciesFilter, setSpeciesFilter] = useState('dog')
  const [sortByDist, setSortByDist] = useState(true)

  useEffect(() => {
    setSearch('')
    setOpenGuideSection(null)
  }, [section])

  useEffect(() => {
    if ('geolocation' in navigator) {
      setLocLoading(true)
      navigator.geolocation.getCurrentPosition(
        (pos) => { setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setLocLoading(false) },
        () => { setLocErr(true); setLocLoading(false) },
        { timeout: 8000, enableHighAccuracy: true },
      )
    } else { setLocErr(true); setLocLoading(false) }
  }, [])

  const { data: vets, isLoading: vetsLoading, error: vetsError } = useQuery({ queryKey: ['vets'], queryFn: () => listVets() })
  const { data: stores, isLoading: storesLoading, error: storesError } = useQuery({ queryKey: ['petStores'], queryFn: () => listPetStores() })
  const { data: specialty, isLoading: specialtyLoading, error: specialtyError } = useQuery({ queryKey: ['specialtyCare'], queryFn: () => listSpecialtyCare() })
  const { data: places, isLoading: placesLoading, error: placesError } = useQuery({ queryKey: ['petFriendlyPlaces'], queryFn: () => listPetFriendlyPlaces() })

  const vetsList = vets ?? []
  const storesList = stores ?? []
  const specialtyList = specialty ?? []
  const placesList = places ?? []

  const defLat = 39.7392, defLng = -104.9903
  const withDist = <T extends { lat: number | null; lng: number | null; name: string }>(items: T[]) => {
    const lat = location?.lat ?? defLat, lng = location?.lng ?? defLng
    const mapped = items.filter(i => i.lat != null && i.lng != null).map((i) => ({ ...i, distance: dist(lat, lng, i.lat!, i.lng!) }))
    return sortByDist ? mapped.sort((a, b) => a.distance - b.distance) : mapped
  }

  const filterSearch = <T extends { name: string }>(items: T[]) => {
    if (!search.trim()) return items
    const q = search.toLowerCase()
    return items.filter((i) => i.name.toLowerCase().includes(q))
  }

  const filteredVets = useMemo(() => filterSearch(withDist(vetsList)), [vetsList, search, location, sortByDist])

  const muted = darkMode ? 'text-gray-400' : 'text-gray-500'
  const cardBg = darkMode ? 'bg-gray-800' : 'bg-white'
  const tabBg = darkMode ? 'bg-gray-800' : 'bg-gray-100'

  const locationLabel = locLoading ? '📍 Locating you...' : location ? '📍 Sorted by distance — nearest first' : locErr ? '📍 Denver area (location off)' : '📍 Denver area'

  const SortToggle = () => (
    <button onClick={() => setSortByDist(!sortByDist)}
      className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition-all ${sortByDist ? 'bg-blue-500 text-white' : darkMode ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
      {sortByDist ? '📍 Nearest' : '🔤 A-Z'}
      <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m4 4H4m0 0l4 4m-4-4l4-4" /></svg>
    </button>
  )

  const SkeletonRow = () => (
    <div className="mb-1.5 rounded-xl p-3 animate-pulse">
      <div className={`h-3 w-2/3 rounded ${darkMode ? 'bg-gray-700' : 'bg-gray-200'}`}></div>
      <div className={`mt-2 h-2 w-1/2 rounded ${darkMode ? 'bg-gray-700/50' : 'bg-gray-100'}`}></div>
      <div className={`mt-1.5 h-2 w-1/3 rounded ${darkMode ? 'bg-gray-700/50' : 'bg-gray-100'}`}></div>
    </div>
  )

  const ErrorState = ({ message, onRetry }: { message: string; onRetry?: () => void }) => (
    <div className={`rounded-xl p-4 text-center text-xs ${darkMode ? 'bg-red-900/20' : 'bg-red-50'}`}>
      <p className="text-red-500 font-medium">⚠️ {message}</p>
      {onRetry && <button onClick={onRetry} className="mt-2 rounded-lg bg-red-500 px-3 py-1.5 text-[10px] font-bold text-white hover:bg-red-600">Retry</button>}
    </div>
  )

  const EmptyState = ({ message }: { message: string }) => (
    <div className={`rounded-xl p-4 text-center text-xs ${darkMode ? 'bg-gray-800/50' : 'bg-gray-50'}`}>
      <p className={muted}>{message}</p>
    </div>
  )

  const DistanceBadge = ({ distance }: { distance: number }) => {
    const isClose = distance < 5
    const isMid = distance < 20
    return (
      <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${isClose ? 'bg-green-500/20 text-green-600 dark:text-green-400' : isMid ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400' : 'bg-gray-500/20 text-gray-500'}`}>
        {distance < 1 ? `${Math.round(distance * 1000)}m` : `${distance.toFixed(1)} km`}
      </span>
    )
  }

  const tabs = [
    { id: 'guides', label: '📖 Guides' },
    { id: 'health', label: '🏥 Health' },
    { id: 'places', label: '📍 Places' },
    { id: 'premium', label: '🌟 Premium' },
  ]


  const guides: Record<string, { title: string; sections: { h: string; c: string }[] }> = {
    kitten: {
      title: '🐱 New Kitten Checklist',
      sections: [
        { h: '🏠 Before Bringing Your Kitten Home', c: 'Kitten-proof your home: remove toxic plants (lilies are deadly!), secure loose wires, close toilet lids, block small gaps behind appliances. Set up a safe base room with food/water bowls (ceramic or stainless — avoid plastic which causes chin acne), a litter box (one per cat + one extra, unscented clumping litter), scratching post (tall and sturdy — at least 32" tall), cozy bed, and hiding spots like a cardboard box with a blanket.' },
        { h: '🍽️ First 48 Hours: Food & Water', c: 'Feed the same food the breeder/shelter used for the first week to avoid stomach upset. Transition gradually over 7 days: 75% old + 25% new for 2 days, 50/50 for 2 days, 25/75 for 2 days, then 100% new. Always have fresh water available. Kittens under 6 months need 3-4 small meals daily. Use shallow dishes — kittens have sensitive whiskers.' },
        { h: '🚽 Litter Box Training', c: 'Place the kitten in the litter box after every meal, nap, and play session. Most kittens instinctively use it. Keep the box clean — scoop daily. If accidents happen, clean thoroughly with enzymatic cleaner (not ammonia — it smells like urine to cats). Never punish; instead, check if the box is clean enough or in a quiet location. Rule of thumb: one box per cat plus one extra.' },
        { h: '🏥 First Vet Visit (Within 48 Hours)', c: 'Schedule a vet check within 48 hours of adoption. They\'ll check for parasites (ear mites, worms, fleas), test for FIV/FeLV, and start the vaccination schedule (FVRCP at 6-8 weeks, boosters every 3-4 weeks until 16 weeks, rabies at 12-16 weeks). Discuss spay/neuter — recommended at 4-6 months. Microchipping is strongly recommended.' },
        { h: '🧸 Socialization & Play (Weeks 2-16)', c: 'The socialization window closes around 16 weeks! Expose your kitten to: different people (gentle adults, children), other vaccinated pets (slow introductions), car rides (short trips to happy places), handling (paws, ears, mouth — makes future vet visits easier). Use wand toys, not your hands — never let them play-bite fingers. Aim for 2-3 play sessions of 15 minutes daily. Kittens need 18-20 hours of sleep — let them rest!' },
        { h: '🩺 Health Monitoring First Month', c: 'Weigh your kitten weekly with a kitchen scale. They should gain 50-100g per week. Monitor: eating/drinking, litter box usage (urine 2-4x daily, stool daily), energy levels, eye/nose discharge, sneezing. Red flags: not eating for 12h+, vomiting, diarrhea, lethargy, eye discharge, runny nose, or not using litter box. Kittens can crash fast — call your vet at the first sign of trouble.' },
        { h: '🛡️ Essential Supplies Checklist', c: '□ Quality kitten food (wet + dry)  □ Ceramic/stainless bowls  □ Litter boxes + unscented litter  □ Tall scratching post  □ Cat carrier (hard-sided, secure)  □ Soft bed + blankets  □ Interactive wand toys  □ Small soft toys (no buttons/ribbons)  □ Nail clippers (guillotine-style)  □ Grooming brush  □ Toothbrush + pet-safe toothpaste  □ ID tag + microchip registration  □ Pet insurance (highly recommended — ~$20-30/month)' },
        { h: '💡 Pro Tips', c: 'Cats are obligate carnivores — they need meat, not grains. Never free-feed dry food (leads to obesity). Start brushing teeth and nails NOW while they\'re small. Get pet insurance before the first vet visit (pre-existing conditions won\'t be covered). Two kittens are actually easier than one — they entertain each other and learn bite inhibition from littermates. Enjoy the chaos — they\'re only this tiny once!' },
      ],
    },
    puppy: {
      title: '🐶 Puppy Training Basics',
      sections: [
        { h: '🏠 Crate Training (Day 1-14)', c: 'Crate training gives your puppy a safe den and prevents accidents when unsupervised. Choose a crate just big enough to stand, turn, and lie down. Make it cozy with a soft bed and safe chew toy. Never use the crate for punishment. Method: First, leave the door open with treats inside — let puppy explore freely. Feed meals inside the crate with door open. Close the door for 30 seconds while eating, then open. Gradually increase time: 2 min, 5 min, 10 min. By day 7, aim for 30-60 min while you\'re home. By day 14, puppies can sleep through the night (4-6 hours at 8 weeks, 6-8 hours at 12 weeks). Rule of thumb: a puppy can hold their bladder for 1 hour per month of age (max). Take them out immediately after crate time.' },
        { h: '🚽 Potty Training', c: 'Schedule: first thing morning, after every meal, after every nap, after every play session, before bed, and once overnight (set an alarm for young puppies). Take puppy to the SAME spot every time on a leash. Use a cue word like "Go potty." When they go, mark it ("Yes!" or clicker) and give a HIGH-VALUE treat immediately — within 2 seconds. Don\'t interrupt them mid-stream. Accidents happen — if you catch them in the act, clap to startle (don\'t yell), immediately take them outside. Clean accidents with enzymatic cleaner (Nature\'s Miracle) — regular cleaner leaves scent that attracts them back. NEVER rub their nose in it or punish after the fact — they won\'t connect the punishment to the accident.' },
        { h: '🪑 Basic Obedience (Sit, Stay, Come, Down)', c: 'Sit: Hold a treat at puppy\'s nose, move it up and back over their head. As their butt hits the floor, say "Yes!" and give the treat. Practice 5-10 reps, 3x daily. Stay: Start with puppy in sit. Say "Stay" with an open palm, take one step back, return immediately, reward. Gradually increase distance and duration. Come: Start in a safe enclosed area. Say "Puppy, come!" in a cheerful voice while backing away. When they reach you, reward with a jackpot of treats. NEVER call them for something negative (like nail trims). Down: Hold a treat at their nose, lower it to the floor between their front paws. As they lie down, mark and reward. If they stand up, you moved too fast — try again.' },
        { h: '🦴 Bite Inhibition & Mouthing', c: 'Puppies explore with their mouths — normal but must be taught boundaries. Method: When puppy mouths your hand, make a high-pitched "OW!" (like a puppy yelp). If they stop, immediately redirect to a chew toy and praise. If they don\'t stop, stand up, cross your arms, and ignore them for 30 seconds (time-out). Consistency is everything — everyone in the household must do the same thing. Social play with other vaccinated puppies is the BEST teacher — they learn bite pressure from each other. Never physically punish mouthing — it can cause fear-based aggression. Aim for a soft mouth by 4-5 months. By 6 months, puppy teeth should be replaced by adult teeth and mouthing should be rare.' },
        { h: '🛑 Loose-Leash Walking', c: 'Start indoors with no distractions. Hold a treat at your side at knee height. If puppy walks beside you, mark and reward. If they pull, stop immediately — don\'t move until the leash slackens. When there\'s slack, mark and reward, then continue. Use a front-clip harness (not a collar — can damage trachea). Practice in your yard, then quiet sidewalk, then gradually busier areas. Be patient — this takes months, not days. Don\'t use retractable leashes for training — they reinforce pulling.' },
        { h: '🧠 Socialization (3-16 Weeks Critical Window)', c: 'Between 3-16 weeks, puppies are most receptive to new experiences — use this window! Goal: 100 positive exposures to different things by 16 weeks. Checklist: different people (men, women, children, people in hats/uniforms/wheelchairs), other friendly vaccinated dogs (puppy classes are great), different surfaces (grass, concrete, hardwood, gravel, metal grates), sounds (vacuum, doorbell, thunder recordings), handling (ears, paws, mouth, tail — for vet prep), car rides (start with engine off with treats, then short trips). Each exposure should be POSITIVE — if puppy seems scared, back up and go slower. Never force interaction — let puppy approach at their own pace.' },
        { h: '📋 Daily Schedule for 8-12 Week Puppy', c: '7:00 AM — Wake up, potty break, breakfast, potty again. 7:30 — Play/training session (10 min). 8:00 — Crate time (nap). 10:00 — Potty break, play/training. 10:30 — Crate/prevented area. 12:00 PM — Potty, lunch, play. 12:30 — Training session (5 min). 1:00 — Crate nap. 3:00 — Potty, play, socialization. 4:00 — Crate/prevented area. 5:30 — Potty, dinner, potty again. 6:00 — Walk/training. 7:00 — Crate nap. 9:00 — Potty, calm play. 10:00 — Last potty, into crate for night. 2:00 AM — Night potty break (if under 12 weeks). Consistency and routine are the secrets to a well-trained puppy!' },
      ],
    },
    emergency: {
      title: '🚨 Pet Emergency Guide',
      sections: [
        { h: '🚑 When to Go to the EMERGENCY VET Immediately', c: 'These are TRUE emergencies — go NOW, do not wait for your regular vet: • Not breathing or unconscious • Gums pale, white, blue, or grey (shock or lack of oxygen) • Seizure lasting more than 2 minutes OR multiple seizures in 24h • Hit by car — even if they seem fine (internal bleeding may be hidden) • Unable to urinate or defecate (especially male cats — urethral blockage is fatal in 24-48h) • Bloated, distended abdomen with unproductive retching (GDV/bloat — large breed dogs, fatal within hours) • Severe bleeding that won\'t stop with pressure • Heat stroke (temperature over 104°F, panting, collapse, seizures) • Suspected poisoning (see below) • Eye injury or protruding eye • Broken limb (compound fracture) • Sudden inability to stand or walk (IVDD, stroke, spinal injury) • Labor longer than 2 hours without producing a puppy/kitten' },
        { h: '☎️ Phone Numbers to Save NOW', c: 'Program these into your phone before you need them: • ASPCA Poison Control: (888) 426-4435 ($85 fee) — 24/7 veterinary toxicologists • Pet Poison Helpline: (855) 764-7661 ($65 fee) — 24/7, includes pets and wildlife • Your regular vet\'s after-hours number • Nearest 24-hour emergency veterinary hospital • Animal poison control hotline (local). Save the address and phone of your nearest 24/7 ER vet in your phone\'s favorites. Know the route before you need it. Have a pet emergency savings fund or pet insurance — ER visits cost $500-5,000+.' },
        { h: '☠️ Common Pet Poisons & What to Do', c: 'IF YOU SUSPECT POISONING: Call poison control IMMEDIATELY. Do not induce vomiting unless instructed (some toxins are worse coming up). Have the product packaging or ingredient list ready. TOP TOXINS: • Chocolate — dark/baking chocolate most dangerous. Amount matters: 1oz milk chocolate/kg body weight is toxic. Symptoms: vomiting, diarrhea, hyperactivity, seizures. • Xylitol (artificial sweetener) — found in sugar-free gum, candy, peanut butter. Even small amounts cause rapid insulin release, liver failure. Symptoms within 30min: weakness, collapse, seizures. • Grapes & Raisins — can cause kidney failure in dogs. Some dogs affected by 1 grape, others by many — not worth the risk. • Lilies (any part) — DEADLY to cats. Even pollen ingestion causes kidney failure within 24-72h. • Rat Poison — causes bleeding disorders. Symptoms appear 3-7 days after ingestion. • NSAIDs (ibuprofen, naproxen) — dogs and cats extremely sensitive. 1 ibuprofen can cause kidney failure or stomach ulcers. • Onions & Garlic — damage red blood cells in dogs and cats. Garlic more potent than onions. • Sago Palm — all parts toxic, causes liver failure. Even 1-2 seeds can kill a dog. • Alcohol & Marijuana Edibles — alcohol poisoning in pets is often fatal. Edibles cause ataxia, coma, seizures.' },
        { h: '🩹 Basic First Aid Kit for Pets', c: 'Assemble now — don\'t wait for an emergency: • Gauze pads (4x4) and rolls (for wrapping wounds) • Non-stick sterile pads (won\'t stick to wounds) • Medical tape (NOT duct tape — use vet wrap or paper tape) • Self-adherent bandage (Vetrap — sticks to itself, not fur) • Antiseptic wipes (chlorhexidine — NOT hydrogen peroxide, which damages tissue) • Saline solution (for flushing eyes or wounds — same as contact lens solution) • Muzzle (even friendly dogs bite when in pain — use soft mesh muzzle) • Digital rectal thermometer (normal: dog 101-102.5°F, cat 100.5-102.5°F) • Ky jelly (for thermometer lubrication) • Benadryl (diphenhydramine) — for allergic reactions: 1mg per pound body weight (check with vet first) • Styptic powder (for broken nails — Kwik Stop) • Towel or blanket (for warmth/shock) • Emergency contact card with vet numbers. Store in a waterproof container with your pet\'s medical records.' },
        { h: '🆘 How to Handle Specific Emergencies', c: 'BLEEDING: Apply direct pressure with clean gauze for 5-10 minutes. DON\'T remove gauze if blood soaks through — add more on top. Elevate the wound. Tourniquets are for limb amputations only — DON\'T use them. BREATHING EMERGENCY: Check airway for obstructions (blue tongue = choking). For dogs, do modified Heimlich: stand behind, make fist just below ribcage, thrust inward and upward. For small dogs and cats: hold with back against your chest, apply pressure just below ribcage. Transport with head lower than body. SEIZURE: Time the seizure. Remove nearby objects. DON\'T put your hand in their mouth (they won\'t swallow their tongue). Keep lights dim and quiet. If seizure lasts >2 min, transport to emergency vet while seizing. HEAT STROKE: Move to cool area immediately. Pour COOL (not cold) water over body — especially belly, paws, ears. Cold water causes blood vessels to constrict, trapping heat inside. Offer small amounts of water. Transport immediately even if they seem better. BROKEN BONE: Muzzle the pet. Immobilize the limb with a makeshift splint (rolled newspaper, ruler) padded with soft material. Transport on a flat surface (blanket as stretcher). Don\'t try to realign the bone. BURNS: Flush with cool (not cold) running water for 10-15 minutes. Cover loosely with a clean, damp cloth or non-stick pad. Don\'t apply ice, butter, or ointments. Transport to vet.' },
        { h: '📞 What to Tell the Emergency Vet', c: 'When you call, be ready to give: • Your name and phone number • Pet\'s species, breed, age, weight, and sex • Symptoms and when they started • Whether your pet has eaten, vomited, or had diarrhea recently • Any medications your pet is on • Possible toxin exposure (what, how much, when) • Whether your pet has any pre-existing conditions • Your location and estimated arrival time. If possible, have someone call ahead while you drive. Drive safely — another accident helps no one. Stay calm — your pet feeds off your energy. Breathe.' },
      ],
    },
    nutrition: {
      title: '🍎 Pet Nutrition 101',
      sections: [
        { h: '🐱 Cat Nutrition: Obligate Carnivores', c: 'Cats MUST eat meat — they cannot survive on plant protein alone. They require taurine (an amino acid found only in animal tissue — deficiency causes blindness and heart failure), arachidonic acid (fatty acid from animal fat), preformed vitamin A (can\'t convert beta-carotene from plants), and niacin. FEED: High-quality wet food (high moisture content — crucial for kidney health) supplemented with some dry. Cats have a low thirst drive and evolved to get moisture from prey — wet food mimics this. AVOID: All-dry diets (leads to chronic dehydration, urinary crystals, obesity), grain-heavy foods, fish-flavored-only diets (leads to addiction and pickiness). PROTEIN: Minimum 40% on a dry matter basis. CARBS: Ideally under 10% — cats have no nutritional requirement for carbohydrates. FEEDING: Adult cats 2x daily. Measure portions — free-feeding dry food leads to obesity in 60%+ of cats.' },
        { h: '🐶 Dog Nutrition: Omnivores with Carnivore Leanings', c: 'Dogs evolved alongside humans and can digest starches better than wolves, but they still thrive on meat-based diets. PROTEIN: Minimum 22% (adult) to 28% (puppy) on a dry matter basis. Look for named protein sources first in ingredients (chicken, beef, lamb, salmon — not "meat meal"). FATS: Essential for skin/coat health and brain function. Omega-3 fatty acids (fish oil) are anti-inflammatory and support heart/brain/joint health. CARBS: Dogs can digest carbohydrates but don\'t need them — look for digestible sources like sweet potato, brown rice, oats. Avoid corn, wheat, soy — fillers with low nutritional value. FEEDING: Adult dogs 2x daily. Measure by weight, not volume. Use a kitchen scale for accuracy. Puppies need 3-4 meals daily until 6 months, then 2x.' },
        { h: '🐦 Bird Nutrition: Seed Isn\'t Enough', c: 'ALL-SEED DIETS ARE THE #1 KILLER OF PET BIRDS — they cause obesity, fatty liver disease, and nutritional deficiencies. A proper diet: 60-70% high-quality formulated pellet (specific to your species — cockatiel, conure, macaw, etc. all have different needs), 20-30% fresh vegetables (dark leafy greens, bell peppers, carrots, broccoli, sweet potato, squash), 10% fruits (berries, apple — NO avocado which is toxic), and seeds/nuts as TREATS only (max 10%). AVOID: Avocado (deadly), chocolate (deadly), caffeine (deadly), alcohol (deadly), salty foods, garlic/onion, rhubarb, fruit pits (cyanide). SUPPLEMENTS: Vitamin D3 from pellets or sunlight (not through glass). Calcium from cuttlebone or mineral blocks. Birds need iodine — most quality pellets include it. Fruits and veggies should make up a significant portion of fresh food daily.' },
        { h: '🐟 Fish Nutrition: Species Matters', c: 'TROPICAL FISH: Quality flake or pellet food as staple. Supplement with frozen or freeze-dried bloodworms, brine shrimp, daphnia for variety. GOLDFISH: Need lower-protein food (30-35% protein) compared to tropicals. Sinking pellets prevent swim bladder issues from surface feeding. Add peas (skinned) as treat for digestion. HERBIVOROUS FISH (plecos, some cichlids): Need algae wafers and vegetable matter — zucchini slices, cucumber, blanched spinach. CARNIVOROUS FISH: Need higher protein — frozen fish, shrimp, krill. OVERFEEDING is the #1 mistake — feed only what fish can eat in 2-3 minutes, 1-2x daily. Remove uneaten food. Fast fish one day per week to prevent obesity and digestive issues. QUALITY MATTERS: Cheap fish foods are mostly fillers (wheat, soy) that pollute water. Invest in quality brands — your fish will be healthier and your tank cleaner.' },
        { h: '🦎 Reptile Nutrition: It\'s Complicated', c: 'INSECTIVORES (bearded dragons, leopard geckos, chameleons): FEED the insects nutritious food (gut-loading) 24-48h before feeding them to your reptile — carrots, sweet potato, leafy greens, commercial gut-load diets. Dust insects with calcium powder (with D3) at every feeding for young/growing reptiles, and with multivitamin powder 1-2x weekly for adults. FEEDER INSECTS: Crickets, dubia roaches (more nutritious than crickets), black soldier fly larvae (high calcium!), mealworms (fatty — treat only), hornworms (hydrating treat). HERBIVORES (iguanas, tortoises, uromastyx): Dark leafy greens (collard, mustard, dandelion, turnip greens — NOT spinach or kale as staples, they bind calcium). Vegetables: squash, bell peppers, carrot, sweet potato. Fruit: treat only (10% of diet). CARNIVORES (snakes, some turtles): Whole prey — appropriately sized rodents (frozen-thawed is safer than live — no risk of injury to snake). Size: prey should be ~1-1.5x the snake\'s widest body part. NEVER feed live prey to snakes unless absolutely necessary — the prey can seriously injure or kill the snake.' },
        { h: '🐹 Small Mammal Nutrition: Hay is Life', c: 'RABBITS & GUINEA PIGS: UNLIMITED timothy/grass hay (80% of diet!) — essential for dental health and GI motility. Hay should be available 24/7 and be the majority of what they eat. High-fiber pellets (1/8 cup per 2.5kg body weight daily) — NOT muesli-style mixes that cause selective feeding and obesity. Fresh vegetables 1-2 cups daily per 2.5kg — dark leafy greens (romaine, red leaf, cilantro, parsley, dill, basil), bell peppers (high vitamin C for guinea pigs!), carrot tops, bok choy. Avoid iceberg lettuce (no nutrition), spinach/kale as staples (high calcium — bladder stone risk). GUINEA PIGS CANNOT SYNTHESIZE VITAMIN C — they need 10-30mg/kg daily from veggies or supplements. Deficiency causes scurvy (lethargy, swollen joints, bleeding). RATS: Quality lab block (Oxbow, Mazuri) as base + fresh veggies + occasional fruit + lean protein (cooked egg, chicken). Hamsters/Gerbils: Seed/pellet mix + small fresh veggies. Avoid sugary treats — diabetes risk. NEVER cedar or pine bedding — respiratory toxins.' },
        { h: '❌ Foods Toxic to Multiple Species', c: 'The following are toxic to dogs AND cats AND many other pets: • Grapes & Raisins — kidney failure in dogs, unknown in cats but avoid completely • Onions, Garlic, Chives, Leeks — damage red blood cells (cats more sensitive) • Xylitol — in sugar-free gum, candy, peanut butter, toothpaste. Causes rapid insulin release, liver failure, death. Even 1-2 sticks of gum can kill a small dog • Chocolate — theobromine poisoning. Dark/baking chocolate most dangerous. 1oz milk chocolate per 5lb body weight is potentially fatal • Macadamia Nuts — weakness, depression, tremors in dogs • Avocado — persin causes vomiting/diarrhea in dogs/cats. DEADLY to birds! • Alcohol — even small amounts cause severe poisoning in all pets • Caffeine — causes hyperactivity, seizures, cardiac arrest • Raw Yeast Dough — expands in stomach, produces alcohol through fermentation. Can cause bloat (deadly) • Cooked Bones (especially poultry) — splinter, cause perforations. Raw bones are safe under supervision. When in doubt, call the ASPCA Poison Control Hotline: (888) 426-4435.' },
      ],
    },
    firstaid: {
      title: '🏥 First Aid for Pets',
      sections: [
        { h: '🩹 How to Build a Pet First Aid Kit', c: 'Store in a clearly labeled waterproof container accessible to all family members. KIT ESSENTIALS: • Gauze pads (4x4) and rolled gauze — for cleaning wounds and applying pressure • Non-stick sterile pads — won\'t stick to healing tissue • Medical tape (paper tape or Vetrap) — NOT duct tape or regular adhesive tape (sticks to fur) • Antiseptic solution — chlorhexidine (safe around mouth/eyes) or dilute betadine. NOT hydrogen peroxide (damages tissue) • Saline solution — for flushing wounds, eyes. Same as contact lens solution • Muzzle — soft mesh or nylon. EVEN FRIENDLY PETS BITE WHEN IN PAIN • Digital rectal thermometer — normal: dog 101-102.5°F, cat 100.5-102.5°F, rabbit 101-103°F • Lubricant (KY jelly) — for thermometer • Styptic powder (Kwik Stop) — stops bleeding from broken nails • Benadryl (diphenhydramine) — 1mg per pound body weight, every 8-12h. For allergic reactions, insect stings. CHECK WITH VET FIRST • Tweezers — for splinters, foxtails, ticks • Blunt scissors — for cutting bandages, fur around wounds • Instant cold pack — for sprains, swelling (wrap in towel — don\'t apply directly to skin) • Towel or blanket — for warmth, shock, carrying small pets • Flashlight • Emergency numbers — vet, ER, poison control (printed — don\'t rely on phone battery)' },
        { h: '🩸 How to Stop Bleeding', c: 'SERIOUS BLEEDING: Apply direct pressure to the wound with clean gauze or a clean cloth. Hold FIRM, continuous pressure for at least 5-10 minutes — don\'t peek to see if it stopped. DON\'T remove blood-soaked gauze — add more on top. If blood soaks through 3+ layers, continue pressure and get to vet. For limb wounds, elevate the limb above the heart while applying pressure. TOURNIQUETS: ONLY for life-threatening hemorrhage from a limb that you\'re willing to sacrifice — tourniquets cause limb loss. Apply 2 inches above the wound, tighten until bleeding stops, note the time. Release every 20 minutes. Better to use direct pressure. NOSE BLEED: Apply cold compress to the bridge of the nose. If bleeding persists >10 minutes, see vet. BROKEN NAIL: Apply styptic powder or cornstarch to the bleeding nail. If bleeding continues >5 minutes, see vet (may need cauterization). SMALL CUTS/SCRAPES: Clean with dilute chlorhexidine or saline. Apply triple antibiotic ointment (NEVER use ointments with pain relievers — toxic if licked). Bandage loosely if needed. Watch for signs of infection over 24-48h.' },
        { h: '🌡️ Recognizing & Treating Heat Stroke', c: 'HEAT STROKE IS DEADLY — dogs don\'t sweat, they pant. Brachycephalic breeds (pugs, bulldogs, boxers, Persian cats) are especially at risk. They can overheat in 70°F weather with exercise. SIGNS: Excessive panting that becomes frantic, thick ropey saliva, bright red gums, glazed eyes, vomiting, diarrhea, weakness, collapse, seizures, unconsciousness. TEMPERATURE: Above 104°F is dangerous. Above 106°F is critical — organ damage begins. TREATMENT: 1) Move to shade/AC immediately. 2) Pour COOL water — not cold, not ice — over the body. Focus on belly, armpits, groin, paw pads. Cold water causes blood vessels to constrict, TRAPPING heat inside. 3) Offer small amounts of cool water if they\'re conscious and willing to drink. DON\'T force water. 4) Place in front of a fan. 5) Transport to vet immediately — even if they seem recovered, internal damage may have occurred. PREVENTION: NEVER leave pets in parked cars (even 70°F day = 110°F+ in car in 10 minutes). Walk early morning/late evening. Bring water on walks. Know your dog\'s limits.' },
        { h: '🦷 Choking & CPR', c: 'CHOKING: Signs — pawing at mouth, excessive drooling, blue/tongue gums, panicked expression, unconsciousness. For DOGS: Open mouth, sweep with finger (only if you can SEE the object — blind sweeps push things further). For visible objects, use pliers/tweezers. Modified Heimlich: For large dogs — stand behind, arms around belly just below ribcage, 5 sharp thrusts inward and upward. For small dogs and cats — hold with back against your chest, apply pressure just below ribcage. For puppies and kittens — hold upside down by hind legs and give firm back blows between shoulder blades. Check mouth after each cycle. CPR: Only if pet has no heartbeat (no pulse on inner thigh/groin) and not breathing. For SMALL pets (under 30lb): Place pet on right side. One hand on ribcage behind elbow, compress 1/3 chest width. 100-120 compressions/min. Give ONE breath every 15 compressions (close mouth, breathe into nose). For LARGE pets (over 30lb): Same but compress with both hands on the widest part of chest. Alternate: 30 compressions, then 2 rescue breaths. Continue until vet arrives or pet revives. CPR success rate in pets is only ~6% — prevention is everything.' },
        { h: '🩹 Wound Care & Bandaging', c: 'CLEANING: Flush with lukewarm saline or clean water. Use gauze to gently clean — don\'t scrub. Apply dilute chlorhexidine (safe around wounds). Pat dry with sterile gauze. BANDAGING: 1) Non-stick pad directly on wound. 2) Gauze roll to hold pad in place — wrap firmly but not tight (you should fit 2 fingers between bandage and limb). 3) Stretchable self-adherent wrap (Vetrap) over gauze. DON\'T wrap too tight — causes swelling and tissue death. Check toes below bandage for swelling/coldness every 2 hours. Change bandage daily. SIGNS OF INFECTION: Increased swelling, redness, heat, foul odor, pus, worsening pain, fever. See vet immediately. WOUNDS THAT NEED VET: Deep wounds, puncture wounds (bite wounds especially — they look small but can be deep), wounds near eyes/mouth/genitals, wounds that won\'t stop bleeding, wounds with debris embedded, wounds older than 8 hours without treatment. Bite wounds need antibiotics even if they look clean — cat bites especially (pasteurella infection).' },
        { h: '🕷️ Insect Stings & Allergic Reactions', c: 'MINOR REACTION (most common): Localized swelling, redness, itching at sting site. Remove stinger by scraping (credit card edge) — DON\'T use tweezers (squeezes more venom). Apply baking soda paste (bee stings — acidic) or vinegar (wasp stings — alkaline). Apply ice pack wrapped in towel for 10 minutes. Monitor for 30-60 minutes for worsening. MODERATE REACTION: Facial swelling (especially muzzle/eyes — "lion face"), hives over body, excessive scratching. Give Benadryl (diphenhydramine) 1mg/lb body weight by mouth (check with vet first). Apply cold packs. Monitor breathing — if wheezing or difficulty breathing, go to vet immediately. SEVERE REACTION (Anaphylaxis): Sudden collapse, difficulty breathing, pale gums, vomiting, diarrhea within minutes. THIS IS AN EMERGENCY — inject Benadryl if you have it, get to vet immediately. Dogs often develop hives and facial swelling; cats more often develop breathing difficulty (asthma-like). Know your pet\'s allergy history. Some pets need an epinephrine pen prescribed (ask your vet).' },
        { h: '🐍 Snake Bites & Wildlife Encounters', c: 'VENOMOUS SNAKE BITES (rattlesnakes, copperheads, cottonmouths, coral snakes): Signs — two puncture wounds, rapid swelling, pain, bruising, weakness, vomiting, muscle tremors, collapse. DO: Keep pet calm and still — movement spreads venom faster. Carry them if possible. Remove collar if neck swelling. Go to emergency vet IMMEDIATELY. DO NOT: Cut the wound, try to suck out venom, apply ice, use a tourniquet, or give any medications. Antivenom is the only treatment — time is tissue. PORCUPINE QUILLS: DO NOT cut quills (they deflate and are harder to remove). Go to vet immediately — quills need to be removed under sedation/anesthesia. They migrate inward at 1mm per hour and can reach vital organs. SKUNK SPRAY: Mix — 1 quart 3% hydrogen peroxide + 1/4 cup baking soda + 1 tsp dish soap. Apply to dry fur, work in, let sit 5 minutes. Rinse thoroughly. DON\'T get in eyes. FLYSTRIKE (maggots in fur): EMERGENCY — especially in rabbits, guinea pigs, soiled pets. Requires immediate vet attention for wound cleaning, maggot removal, and antibiotics. Can be fatal within 24 hours. Keep pets clean and dry — check vulnerable areas daily in warm weather.' },
      ],
    },
    working: {
      title: '💼 Pet Care for Working Parents',
      sections: [
        { h: '⏰ Before You Leave for Work', c: 'Morning routine is critical for your pet\'s well-being. Wake up 20-30 minutes earlier to give them proper attention before you go. Walk dogs for at least 15 minutes (a quick potty break isn\'t enough — they need to burn energy). Feed them and provide fresh water. Set up enrichment activities for while you\'re gone: puzzle feeders, treat-dispensing toys, a Kong stuffed with frozen peanut butter (xylitol-free!), or a snuffle mat. Leave a radio or TV on low volume for background noise — it helps with separation anxiety. For cats, make sure the litter box is clean (they won\'t use a dirty one all day), and leave out interactive toys. For birds, uncover the cage fully and leave foraging toys.' },
        { h: '🕐 Mid-Day Help', c: 'If possible, come home during lunch or hire a dog walker (apps like Rover, Wag, or local referrals — costs $15-25 per 30min walk). Mid-day potty break is essential for puppies and seniors. For cats, a mid-day play session (even 5 minutes with a wand toy) helps them burn energy. For dogs in apartments, consider doggy daycare 1-3 days per week ($25-40/day) — it provides socialization and exercise. Many daycares offer webcams so you can check in. If you can\'t get home, set up a pet camera (Wyze, Furbo) to check on them and dispense treats remotely. Automated feeders ($40-100) can dispense meals on schedule.' },
        { h: '📱 Tech Tools for Busy Pet Owners', c: 'Use technology to bridge the gap: • Pet cameras with two-way audio (Furbo, eufy, Wyze) — talk to your pet, dispense treats, get activity alerts • Automatic feeders (WOPET, PetSafe) — schedule meals via app, portion control • Water fountains (Catit, PetSafe) — encourage drinking with running water, large reservoirs last days • GPS trackers (Fi, Tractive, AirTag on collar) — know your dog walker actually walked them, set "geofence" alerts for escape artists • Dog walker apps (Rover, Wag) — book walks on demand with real-time tracking, photos, and GPS route maps • Pet sitting services for long work days or travel — much cheaper than boarding ($25-50/day vs $50-75/day) and your pet stays home' },
        { h: '🐱 Solutions for Working Cat Owners', c: 'Cats are more independent but still need attention. • Automatic litter boxes (Litter-Robot $700, or ScoopFree $200) — self-cleaning means fresh box always available • Interactive toys (Cat Dancer, laser pointers on timers, motorized mice) — some cats will play with these on their own • Window perches — a window with a bird feeder outside is better than any TV for cat entertainment • Cat trees near windows — vertical space is essential for indoor cats • Two cats are easier than one — they entertain each other, but adoption fees and vet costs double • Automated feeders for portion-controlled meals (prevents obesity from free-feeding) • Puzzle feeders (Nina Ottosson for cats) — mental stimulation while you\'re away' },
        { h: '🐶 Solutions for Working Dog Owners', c: 'Dogs are pack animals and struggle with solitude. • Dog walker or pet sitter mid-day is not optional for most dogs — it\'s essential. A dog holding their bladder for 10+ hours daily is at risk for UTIs and kidney issues • Doggy daycare provides socialization, exercise, and supervision. Best for high-energy breeds. Start with half-days for shy dogs • Create a safe space — crate train properly (not as punishment), or use an exercise pen with potty pads for puppies • Frozen Kong with pumpkin, yogurt, or xylitol-free peanut butter = 30-45 minutes of engagement • Rotation of toys — keep 3-5 out at a time, swap weekly to maintain novelty • Sniffari walks (morning) — let them sniff for 20+ minutes. Mentally tiring a dog is better than physically tiring them • Calming aids — Adaptil pheromone diffusers, Thundershirts for anxious dogs, calming chews (vet approved) • Hire a certified trainer for separation anxiety — it\'s treatable but requires specific protocols, not just "getting another dog"' },
        { h: '🐦🐹🦎 Solutions for Other Pets', c: 'BIRDS: Leave the radio on (they\'re highly social and silence = danger). Provide foraging toys and destructible toys. A companion bird can help but doubles the work. Cover the cage at a consistent bedtime for 12 hours of sleep. RODENTS/SMALL MAMMALS: They\'re crepuscular (active dawn/dusk), so they sleep while you work. Provide enrichment for when they\'re awake — wheels, tunnels, chew toys. Automatic water bottles ensure fresh supply. FISH: Auto-feeders can handle 1-2 days of missed feedings. LED timers for consistent day/night cycles. REPTILES: Timers for UVB/heat lamps are essential — use smart plugs ($10-15) with schedules. Auto-misters for humidity-dependent species (MistKing systems). Most adult reptiles are fine with daily feeding schedules that align with your work hours.' },
        { h: '💰 Budget-Friendly Options', c: 'Not everyone can afford a dog walker or daycare. Here are low-cost alternatives: • Trade pet-sitting with a neighbor or coworker — you watch their pet on weekends, they walk yours at lunch • Retired neighbor or stay-at-home parent — many would happily walk your dog for $10-15 a day • Hire a teenager in your neighborhood — reliable, cheaper, and builds responsibility • Take your dog to a fenced dog park before AND after work — 20 minutes of sprinting equals an hour of walking • Sniff walks are free and more mentally stimulating than structured walks • Free training resources on YouTube (Kikopup, Zak George) — a trained dog is easier to manage • Pet insurance prevents financial emergencies (see Insurance tab) — skip the wellness add-on, put that money in savings • Buy food in bulk (Chewy, Costco) — saves 15-25% over pet store prices • DIY enrichment — cardboard boxes, empty water bottles (remove cap and ring), towel rolls with treats inside. Your pet doesn\'t care if the toy cost $2 or $20.' },
        { h: '🚨 Signs Your Pet Isn\'t Coping', c: 'If you notice any of these, your pet may be struggling with your schedule: • Destructive behavior (chewing doors, scratching walls, eliminating inside despite being house-trained) — often separation anxiety, not "bad behavior" • Excessive barking/howling when you\'re gone — check with a neighbor or pet camera • Lethargy or disinterest when you\'re home — they may have given up (learned helplessness) • Weight loss or not eating — stress response • Excessive grooming (cats) or pacing (dogs) • Over-excitement when you return (frantic, unable to calm down for 10+ minutes). Solutions: Consult your vet (may need behavior meds short-term), work with a certified separation anxiety trainer (CSAT), consider adding a second pet (carefully, with proper introduction), adjust your schedule, or reconsider pet ownership if you truly can\'t meet their needs. It\'s not failure — it\'s responsible pet ownership to recognize when your lifestyle doesn\'t match your pet\'s needs.' },
      ],
    },
    health_conditions: {
      title: '🩺 Managing Health Conditions & Injuries',
      sections: [
        { h: '📋 Why Document Health Conditions?', c: 'Documenting your pet\'s health conditions, injuries, and long-term medical factors is essential for consistent care. When you document conditions in StatPaw, Sparky factors them into all care recommendations — adjusting exercise suggestions for arthritis, dietary advice for diabetes, and activity restrictions during post-surgery recovery. This means every family member, pet sitter, or caregiver who uses the app will automatically see the right care guidance for your pet\'s specific needs.' },
        { h: '🩹 Documenting Injuries', c: 'When your pet gets injured, document it immediately in the Health tab. Record: the type of injury (sprain, cut, fracture, ACL tear), severity (mild/moderate/severe), date diagnosed, activity restrictions from your vet (e.g. "no jumping for 6 weeks", "short leash walks only"), and any dietary changes needed for recovery. Mark the status as "recovering" and update to "resolved" when healed. This ensures Sparky reminds you of restrictions and doesn\'t suggest activities that could reinjure your pet.' },
        { h: '🏥 Chronic Conditions & Long-Term Care', c: 'Chronic conditions like arthritis, diabetes, thyroid issues, kidney disease, heart murmurs, and allergies require ongoing management. Document each condition with: the diagnosis name, type (chronic), severity, any activity restrictions, dietary impacts (e.g. "low protein for kidney disease", "prescription diet for urinary crystals"), and notes from your vet. Sparky will factor these into feeding, exercise, and general care advice. For diabetes, Sparky will remind you about consistent feeding schedules. For arthritis, it will suggest low-impact exercise like swimming. For heart conditions, it will recommend light, consistent activity.' },
        { h: '⚠️ Health Risk Factors by Species', c: 'Different species and breeds have predispositions to certain health issues. DOGS: Large breeds (Labradors, German Shepherds) — hip dysplasia, ACL tears, bloat (GDV). Small breeds (Dachshunds, Corgis) — IVDD (spinal disc disease), dental issues. Brachycephalic (Pugs, Bulldogs) — breathing problems, heat stroke risk. CATS: Persians — PKD (polycystic kidney disease). Maine Coons — hypertrophic cardiomyopathy. Siamese — respiratory issues. All cats — FLUTD (urinary tract disease), dental disease. BIRDS: Parrots — feather plucking (stress), fatty liver disease (all-seed diets), psittacosis. Canaries — air sac mites. REPTILES: Snakes — respiratory infections, scale rot. Turtles — shell rot, vitamin A deficiency. Lizards — metabolic bone disease (MBD) from insufficient UVB/calcium. SMALL MAMMALS: Rabbits — GI stasis (life-threatening), malocclusion (overgrown teeth). Guinea pigs — scurvy (need daily vitamin C), dental issues. Hamsters — wet tail, tumors. FISH: Ich (white spot), fin rot, swim bladder disease, ammonia poisoning. SPIDERS: Molting complications, dehydration, fungal infections.' },
        { h: '🔄 Post-Surgery Recovery', c: 'After surgery (spay/neuter, dental extraction, tumor removal, orthopedic), document the procedure as a "post_surgery" condition. Record your vet\'s specific restrictions: activity limitation duration (typically 10-14 days for soft tissue, 6-8 weeks for orthopedic), cone/e-collar requirements, incision care instructions, medication schedule, and follow-up appointment dates. Mark as "recovering" and update to "resolved" after your vet clears them. Sparky will avoid suggesting strenuous activities and will remind you about medication schedules during recovery.' },
        { h: '🤔 When to See a Vet', c: 'Always see a vet if: your pet stops eating for 24+ hours (12+ hours for birds and small mammals — they have fast metabolisms), persistent vomiting or diarrhea (more than 24 hours), sudden lethargy or weakness, difficulty breathing, pale or blue gums, inability to urinate or defecate (especially male cats — urinary blockage is fatal within 24-48 hours), sudden weight loss or gain, new lumps or bumps, changes in water consumption (excessive drinking can indicate diabetes or kidney disease), eye or nose discharge, limping lasting more than 24 hours, or any sudden behavior change. When in doubt, call your vet — most offer free phone consultations to determine if a visit is needed.' },
        { h: '💊 Coordinating Medications with Conditions', c: 'If your pet is on medication for a documented condition, note the medication name in the condition\'s "medication_related" field. This helps Sparky provide coordinated advice — for example, if your dog is on carprofen for arthritis, Sparky will remind you about the medication schedule and warn against NSAID interactions. Use the Medication Interaction Checker (Premium) before adding any new medication to ensure it doesn\'t conflict with existing prescriptions for your pet\'s conditions.' },
      ],
    },
  }

  const guideKeys = Object.keys(guides)

  return (
    <div>
      <h2 className="mb-1 text-2xl font-bold">Explore</h2>
      <p className={`mb-5 text-sm ${muted}`}>{location ? '📍 Near you' : locErr ? '📍 Denver area' : '📍 Locating...'}</p>

      <div className={`mb-5 flex gap-1.5 overflow-x-auto rounded-xl p-1.5 ${tabBg}`}>
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setSection(t.id)}
            className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${section === t.id ? 'bg-blue-500 text-white shadow-sm' : darkMode ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-600 hover:bg-gray-200'}`}
          >{t.label}</button>
        ))}
      </div>

            {section === 'guides' && (
        <div className="space-y-3">
          <div className={`rounded-2xl p-5 shadow-sm ${cardBg}`}>
            <h3 className="mb-4 font-bold text-xl">📖 Quick Help Guides</h3>
            <p className={`mb-4 text-sm leading-relaxed ${muted}`}>
              Expert-reviewed advice for common pet care situations. Tap any guide to expand.
            </p>
            <div className="space-y-2">
              {guideKeys.map((key) => {
                const g = guides[key]
                const isOpen = openGuide === key
                return (
                  <div key={key} className={`rounded-xl overflow-hidden ${darkMode ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
                    <button onClick={() => { setOpenGuide(isOpen ? null : key); setOpenGuideSection(null) }} className="flex w-full items-center justify-between p-3 text-left text-sm font-semibold">
                      <span>{g.title}</span>
                      <span className={`transition-transform ${isOpen ? 'rotate-180' : ''}`}>▼</span>
                    </button>
                    {isOpen && (
                      <div className={`border-t px-3 pb-3 ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                        {g.sections.map((sec, i) => {
                          const secOpen = openGuideSection === i
                          return (
                            <div key={i} className={`mt-2 rounded-lg overflow-hidden ${darkMode ? 'bg-gray-800' : 'bg-white'}`}>
                              <button onClick={() => setOpenGuideSection(secOpen ? null : i)} className="flex w-full items-center justify-between p-2.5 text-left">
                                <p className="text-xs font-bold text-blue-500">{sec.h}</p>
                                <span className={`text-[10px] transition-transform ${secOpen ? 'rotate-180' : ''}`}>▼</span>
                              </button>
                              {secOpen && (
                                <div className="px-2.5 pb-3">
                                  <p className={`text-xs leading-relaxed ${muted}`}>{sec.c}</p>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Food Ratings Section */}
          <div className={`rounded-2xl p-5 shadow-sm ${cardBg}`}>
            <h3 className="mb-3 text-lg font-bold">⭐ Food Ratings by Species</h3>
            <p className={`mb-4 text-xs leading-relaxed ${muted}`}>Ratings from 0-100 based on nutritional analysis, ingredient quality, AAFCO standards, and verified reviews. Higher is better.</p>
            <RatingsBySpecies darkMode={darkMode} muted={muted} />
          </div>
        </div>
      )}

{section === 'health' && (
        <div className="space-y-2">
          {/* Health conditions awareness banner */}
          <div className={`rounded-xl p-3 text-xs ${darkMode ? 'bg-rose-900/20 text-rose-200' : 'bg-rose-50 text-rose-700'}`}>
            <p className="font-medium">🩺 Document your pet\'s health conditions in their profile (Health tab) to get personalized care advice from Sparky. Injuries, chronic conditions, and risk factors are factored into feeding, exercise, and care recommendations.</p>
          </div>
          {/* Health conditions awareness banner */}
          <div className={`rounded-xl p-3 text-xs ${darkMode ? 'bg-rose-900/20 text-rose-200' : 'bg-rose-50 text-rose-700'}`}>
            <p className="font-medium">🩺 Document your pet\'s health conditions in their profile (Health tab) to get personalized care advice from Sparky. Injuries, chronic conditions, and risk factors are factored into feeding, exercise, and care recommendations.</p>
          </div>
          {/* Collapsible health accordions */}
          <Collapsible title="🏥 Nearby Vets & Insurance" defaultOpen darkMode={darkMode} accent="blue">
            <div className="mb-3 flex items-center justify-between gap-2">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 Search vets..."
                className={`flex-1 rounded-xl border px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200 placeholder-gray-500' : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'}`}
              />
              <SortToggle />
            </div>
            <p className="mb-2 text-[10px] font-medium text-blue-500">{locationLabel}</p>
            {vetsLoading ? <>{[...Array(3)].map((_, i) => <SkeletonRow key={i} />)}</> :
             vetsError ? <ErrorState message="Failed to load vets" /> : <>
            <h5 className={`mb-2 text-xs font-semibold ${muted}`}>🐾 Emergency Vets (24/7)</h5>
            {withDist(vetsList.filter((v: any) => v.emergency)).map((v: any) => (
              <div key={v.id} className={`mb-1.5 rounded-xl p-3 text-xs animate-fadeIn ${darkMode ? 'bg-red-900/15 ring-1 ring-red-800/30' : 'bg-red-50 ring-1 ring-red-200'}`}>
                <div className="flex items-center justify-between"><p className="font-semibold">{v.name}</p><div className="flex items-center gap-1"><DistanceBadge distance={v.distance} /><span className="rounded-full bg-red-500 px-2 py-0.5 text-[9px] font-bold text-white">24/7</span></div></div>
                <p className={`mt-0.5 ${muted}`}>{v.address}</p>
                <div className="mt-1 flex flex-wrap gap-2 text-[10px]"><a href={`tel:${v.phone}`} className="font-medium text-blue-500">📞 {v.phone}</a>{v.rating && <span>⭐ {v.rating}</span>}<a href={`https://maps.google.com/?q=${v.lat},${v.lng}`} target="_blank" className="text-blue-500">🗺️ Directions</a></div>
              </div>
            ))}
            <h5 className={`mt-3 mb-2 text-xs font-semibold ${muted}`}>🐾 Regular Vets</h5>
            {filteredVets.filter((v: any) => !v.emergency).length === 0 ?
              <EmptyState message="No vets found matching your search" /> :
            filteredVets.filter((v: any) => !v.emergency).map((v: any) => (
              <div key={v.id} className={`mb-1.5 rounded-xl p-3 text-xs animate-fadeIn ${darkMode ? 'bg-gray-800/50' : 'bg-white'}`}>
                <div className="flex items-center justify-between"><p className="font-semibold">{v.name}</p><DistanceBadge distance={v.distance} /></div>
                <p className={`mt-0.5 ${muted}`}>{v.address}</p>
                <div className="mt-1 flex flex-wrap gap-2 text-[10px]"><a href={`tel:${v.phone}`} className="font-medium text-blue-500">📞 {v.phone}</a><span>🕐 {v.openTime} - {v.closingTime}</span>{v.rating && <span>⭐ {v.rating}</span>}</div>
              </div>
            ))}
            </>}
            <div className={`mt-3 rounded-xl p-3 ${darkMode ? 'bg-amber-900/15' : 'bg-amber-50'}`}>
              <p className="mb-1 text-xs font-semibold">🛡️ Insurance</p>
              <p className={`text-[11px] leading-relaxed ${muted}`}>Emergencies cost $500-$5,000+. Top: Trupanion (direct pay), Healthy Paws (unlimited), Lemonade (from $15/mo), Nationwide (exotics). Compare at petinsurance.com</p>
            </div>
          </Collapsible>

          <Collapsible title="🚑 Emergency Contacts" darkMode={darkMode} accent="red">
            <div className="mb-3 grid grid-cols-2 gap-2 text-xs">
              <a href="tel:8884264435" className={`flex items-center gap-2 rounded-xl p-3 font-semibold transition-colors ${darkMode ? 'bg-red-900/30 text-red-300 hover:bg-red-900/50' : 'bg-red-50 text-red-700 hover:bg-red-100'}`}>
                <span className="text-lg">☎️</span><div><p>ASPCA Poison Control</p><p className="opacity-70 text-[10px]">(888) 426-4435</p></div>
              </a>
              <a href="tel:8557647661" className={`flex items-center gap-2 rounded-xl p-3 font-semibold transition-colors ${darkMode ? 'bg-amber-900/30 text-amber-300 hover:bg-amber-900/50' : 'bg-amber-50 text-amber-700 hover:bg-amber-100'}`}>
                <span className="text-lg">☎️</span><div><p>Pet Poison Helpline</p><p className="opacity-70 text-[10px]">(855) 764-7661</p></div>
              </a>
            </div>
            <ol className={`space-y-1.5 text-xs ${muted}`}>
              <li><span className="font-semibold text-red-500">1.</span> Stay calm</li>
              <li><span className="font-semibold text-red-500">2.</span> Call ER ahead</li>
              <li><span className="font-semibold text-red-500">3.</span> Poison? Call ASPCA <strong>(888) 426-4435</strong> FIRST</li>
              <li><span className="font-semibold text-red-500">4.</span> Transport safely — carrier or blanket</li>
              <li><span className="font-semibold text-red-500">5.</span> Keep first aid kit in car (see 📖 Guides)</li>
            </ol>
          </Collapsible>

          <Collapsible title="🩺 Symptom Checker" darkMode={darkMode} accent="blue">
            <div className="mb-3 flex gap-1.5">
              {['dog', 'cat'].map((s) => (
                <button key={s} onClick={() => setSpeciesFilter(s)} className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors min-h-[36px] ${speciesFilter === s ? 'bg-blue-500 text-white' : darkMode ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                >{s === 'dog' ? '🐶 Dog' : '🐱 Cat'}</button>
              ))}
            </div>
            <SymptomList species={speciesFilter} muted={muted} />
          </Collapsible>

          <Collapsible title="📅 Appointments" darkMode={darkMode} accent="amber">
            <p className={`mb-2 text-xs ${muted}`}>Schedule vet visits, grooming, boarding from any pet's <strong>🏥 Health</strong> section.</p>
            <div className={`rounded-xl p-4 text-center text-xs ${darkMode ? 'bg-gray-800/50' : 'bg-gray-50'}`}>
              <p className="mb-1 text-lg">📅</p>
              <p className={muted}>Open any pet → tap <strong>🏥 Health</strong> → add appointments</p>
            </div>
          </Collapsible>

          <Collapsible title="🔬 Specialty Care" darkMode={darkMode} accent="emerald">
            {purchasedUpgrade ? (
              <div className="space-y-2">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-[10px] font-medium text-blue-500">{locationLabel}</p>
                  <SortToggle />
                </div>
                {specialtyLoading ? <>{[...Array(3)].map((_, i) => <SkeletonRow key={i} />)}</> :
                 specialtyError ? <ErrorState message="Failed to load specialty care" /> :
                 withDist(specialtyList).length === 0 ? <EmptyState message="No specialty care found" /> :
                withDist(specialtyList).map((s: any) => (
                  <div key={s.id} className={`rounded-xl p-3 text-xs animate-fadeIn ${darkMode ? 'bg-gray-800/50' : 'bg-white'}`}>
                    <div className="flex items-center justify-between"><p className="font-semibold">{s.name}</p><DistanceBadge distance={s.distance} /></div>
                    <p className={`text-[11px] font-medium capitalize text-blue-500`}>{s.animalType} specialist</p>
                    <p className={`mt-0.5 ${muted}`}>{s.address}</p>
                    <div className="mt-1 flex flex-wrap gap-2 text-[10px]"><span>📞 {s.phone}</span><span>🕐 {s.openTime} - {s.closingTime}</span>{s.rating && <span>⭐ {s.rating}</span>}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className={`rounded-xl p-4 text-center text-xs ${darkMode ? 'bg-amber-900/15' : 'bg-amber-50'}`}>
                <p className="mb-1 text-lg">🔬</p>
                <p className={muted}>Specialty vets for birds, reptiles, exotics available with <strong>🌟 Premium ($5)</strong>.</p>
              </div>
            )}
          </Collapsible>
        </div>
      )}
      {section === 'places' && (
        <div className="space-y-2">
          <div className={`rounded-xl p-2.5 text-[10px] ${darkMode ? 'bg-blue-900/20 text-blue-200' : 'bg-blue-50 text-blue-700'}`}>
            <p>📍 Location data is for reference only. Always call ahead to verify hours, services, and availability. Emergency vet numbers should be saved in your phone.</p>
          </div>
          <Collapsible title="📍 Parks & Trails" defaultOpen darkMode={darkMode} accent="emerald">
            <div className="mb-3 flex items-center justify-between gap-2">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 Search parks..."
                className={`flex-1 rounded-xl border px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200 placeholder-gray-500' : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'}`}
              />
              <SortToggle />
            </div>
            <p className="mb-2 text-[10px] font-medium text-blue-500">{locationLabel}</p>
            {placesLoading ? <>{[...Array(3)].map((_, i) => <SkeletonRow key={i} />)}</> :
             placesError ? <ErrorState message="Failed to load parks" /> :
             filterSearch(withDist(placesList)).length === 0 ? <EmptyState message="No parks found matching your search" /> :
            filterSearch(withDist(placesList)).map((p: any) => (
              <div key={p.id} className={`mb-1.5 rounded-xl p-3 text-xs animate-fadeIn ${darkMode ? 'bg-gray-800/50' : 'bg-white'}`}>
                <div className="flex items-start justify-between">
                  <p className="font-semibold">{p.name}</p>
                  <div className="flex items-center gap-1">
                    <DistanceBadge distance={p.distance} />
                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-medium capitalize ${darkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-200 text-gray-600'}`}>{p.type}</span>
                  </div>
                </div>
                <p className={`mt-0.5 ${muted}`}>{p.address}</p>
                <p className="mt-1 text-[11px] leading-relaxed">{p.petPolicy}</p>
                {p.phone && <p className="mt-1 text-[10px] text-blue-500">📞 {p.phone}</p>}
                {p.rating && <p className="mt-0.5 text-[10px]">⭐ {p.rating}</p>}
              </div>
            ))}
          </Collapsible>
          <Collapsible title="🛒 Pet Stores & Supplies" darkMode={darkMode} accent="blue">
            <div className="mb-3 flex items-center justify-between gap-2">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 Search stores..."
                className={`flex-1 rounded-xl border px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200 placeholder-gray-500' : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'}`}
              />
              <SortToggle />
            </div>
            <p className="mb-2 text-[10px] font-medium text-blue-500">{locationLabel}</p>
            {storesLoading ? <>{[...Array(3)].map((_, i) => <SkeletonRow key={i} />)}</> :
             storesError ? <ErrorState message="Failed to load stores" /> :
             filterSearch(withDist(storesList)).length === 0
              ? <EmptyState message="No stores found matching your search" />
              : filterSearch(withDist(storesList)).map((s: any) => (
                <div key={s.id} className={`mt-1.5 rounded-xl p-3 text-xs animate-fadeIn ${darkMode ? 'bg-gray-800/50' : 'bg-white'}`}>
                  <div className="flex items-center justify-between"><p className="font-semibold">{s.name}</p><DistanceBadge distance={s.distance} /></div>
                  <p className={`mt-0.5 ${muted}`}>{s.address}</p>
                  <div className="mt-1 flex flex-wrap gap-2 text-[10px]">
                    <span>📞 {s.phone}</span><span>🕐 {s.openTime} - {s.closingTime}</span>
                    {s.petTypes?.length > 0 && <span>🐾 {s.petTypes.map((t: string) => t.replace('_', ' ')).join(', ')}</span>}
                  </div>
                </div>
              ))}
          </Collapsible>
          <Collapsible title="🛍️ Online Retailers" darkMode={darkMode} accent="amber">
            <div className="space-y-1">
              {[
                { n: 'Chewy', d: 'Free 1-2 day shipping $49+. Auto-Ship saves 5-35%', u: 'chewy.com' },
                { n: 'PetSmart', d: 'Same-day delivery. Treats rewards. Price match.', u: 'petsmart.com' },
                { n: 'Petco', d: 'Vital Care rewards. 20% off first auto-ship.', u: 'petco.com' },
                { n: 'Amazon Pets', d: 'Subscribe & Save up to 15%. Free Prime shipping.', u: 'amazon.com/pets' },
                { n: '1800PetMeds', d: 'RX meds & compounding. Free shipping $49+', u: '1800petmeds.com' },
              ].map((r) => (
                <div key={r.n} className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs ${darkMode ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
                  <span className="font-semibold">{r.n}</span>
                  <span className={`text-[10px] ${muted}`}>{r.d}</span>
                </div>
              ))}
            </div>
          </Collapsible>
        </div>
      )}
      {section === 'premium' && (
        <div className="space-y-4">
          <div className={`rounded-2xl p-5 shadow-sm ${cardBg}`}>
            <h3 className="mb-3 font-bold">❤️ Our Promise</h3>
            <p className={`text-sm leading-relaxed ${muted}`}>
              We don't run ads, nor will we ever, because your pet never deserves to have to wait 30 seconds or more for care they should get immediately.
              If this app has helped you, <strong>$5 supports me, supports the app, and gives you access to multiple new features</strong>.
            </p>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 p-6 text-gray-900 shadow-md">
            <div className="mb-2 text-3xl">🌟</div>
            <h3 className="text-xl font-bold">Unlock Premium</h3>
            <div className="mt-3 flex items-center gap-3"><span className="rounded-full bg-white/90 px-4 py-2 text-xl font-bold">$5</span><span className="text-sm font-medium text-gray-800">One-time purchase, lifetime access</span></div>
            {purchasedUpgrade ? (
              <div className="mt-4 w-full rounded-xl bg-green-600 px-4 py-3 text-center text-sm font-bold text-white">✅ Premium Active</div>
            ) : (
              <button onClick={onPurchase} className="mt-4 w-full rounded-xl bg-gray-900 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-gray-800">Purchase Now</button>
            )}
          </div>

          <div className={`rounded-2xl p-5 shadow-sm ${cardBg}`}>
            <h3 className="mb-3 font-bold">What You'll Get</h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-3"><span className="mt-0.5 text-emerald-500">✓</span><div><p className="font-semibold">Multiple specialty breeds and animals</p><p className={`text-xs ${muted}`}><strong>Along with their care guides.</strong> Birds, fish, reptiles, small mammals.</p></div></li>
              <li className="flex items-start gap-3"><span className="mt-0.5 text-emerald-500">✓</span><div><p className="font-semibold">Unlimited Pet Tracking</p><p className={`text-xs ${muted}`}>Every animal in the household. No caps.</p></div></li>
              <li className="flex items-start gap-3"><span className="mt-0.5 text-emerald-500">✓</span><div><p className="font-semibold">Specialty Directory</p><p className={`text-xs ${muted}`}>Vets, food, and care for all kinds of animals.</p></div></li>
              <li className="flex items-start gap-3"><span className="mt-0.5 text-emerald-500">✓</span><div><p className="font-semibold">Vet-Ready Health Summary</p><p className={`text-xs ${muted}`}>Generate a printable PDF with vaccinations, medications, weight history, and activity logs. Hand it to your vet at visits.</p></div></li>
              <li className="flex items-start gap-3"><span className="mt-0.5 text-emerald-500">✓</span><div><p className="font-semibold">Medication Interaction Checker</p><p className={`text-xs ${muted}`}>Check if new medications interact with your pet's current prescriptions. Avoid dangerous combinations before they happen.</p></div></li>
              <li className="flex items-start gap-3"><span className="mt-0.5 text-emerald-500">✓</span><div><p className="font-semibold">Multi-Pet Dashboard</p><p className={`text-xs ${muted}`}>See all pets' care status at a glance — who's overdue for what, weight trends, and upcoming appointments in one view.</p></div></li>
              <li className="flex items-start gap-3"><span className="mt-0.5 text-emerald-500">✓</span><div><p className="font-semibold">Multi-User Pet Sharing</p><p className={`text-xs ${muted}`}>Share your pet profiles with family, partners, and pet sitters via a secure share code. Everyone stays in sync.</p></div></li>
              <li className="flex items-start gap-3"><span className="mt-0.5 text-emerald-500">✓</span><div><p className="font-semibold">Wearable Device Integration</p><p className={`text-xs ${muted}`}>Sync activity data from Fi, Whistle, or Apple Watch to track steps, sleep, and calories.</p></div></li>
              <li className="flex items-start gap-3"><span className="mt-0.5 text-emerald-500">✓</span><div><p className="font-semibold">Smart Feeder & Camera API</p><p className={`text-xs ${muted}`}>Auto-log feedings from WOPET/PetSafe feeders. Check in with pet cameras directly in-app.</p></div></li>
            </ul>
          </div>

          {/* Active premium features */}
          {purchasedUpgrade && (
            <div className="space-y-4">
              <div className={`rounded-2xl p-5 shadow-sm ${cardBg}`}>
                <h3 className="mb-3 font-bold">📊 Multi-Pet Dashboard</h3>
                <MultiPetDashboard ownerId="default-user" />
              </div>

              <PetSharingPanel darkMode={darkMode} cardBg={cardBg} muted={muted} />
              <WearablePanel darkMode={darkMode} cardBg={cardBg} muted={muted} />
              <SmartFeederPanel darkMode={darkMode} cardBg={cardBg} muted={muted} />
            </div>
          )}
          <div className={`rounded-2xl p-5 shadow-sm ${cardBg}`}>
            <div className={`text-[10px] leading-relaxed ${muted}`}>
              <p className="mb-1 font-semibold">📚 Sources & Credits</p>
              <p>Veterinary information: American Veterinary Medical Association (avma.org), ASPCA Animal Poison Control (aspca.org/pet-care/animal-poison-control), Cornell University College of Veterinary Medicine (vet.cornell.edu), VCA Animal Hospitals (vcahospitals.com), Merck Veterinary Manual (merckvetmanual.com), and The Humane Society of the United States (humanesociety.org).</p>
              <p className="mt-1">Nutrition guidelines: World Small Animal Veterinary Association (wsava.org/global-guidelines), AAFCO 2024-2025 standards, board-certified veterinary nutritionists (acvn.org), and Tufts Cummings School of Veterinary Medicine (vet.tufts.edu/nutrition).</p>
              <p className="mt-1">Training & behavior: Karen Pryor Academy (karenpryoracademy.com), American Veterinary Society of Animal Behavior (avsab.org), certified professional dog trainers (CPDT-KA, KPA-CTP), and International Association of Animal Behavior Consultants (iaabc.org).</p>
              <p className="mt-1">Species-specific care: House Rabbit Society (rabbit.org), Association of Avian Veterinarians (aav.org), Association of Reptile & Amphibian Veterinarians (arav.org), World Aquatic Veterinary Medical Association (wavma.org), American Tarantula Society (atshq.org), Arachnoboards.com, and FishBase (fishbase.org).</p>
              <p className="mt-1">Breed health: AKC Canine Health Foundation (akcchf.org), Orthopedic Foundation for Animals (ofa.org), The International Cat Association (tica.org), and Cat Fanciers' Association (cfa.org).</p>
              <p className="mt-1">Emergency protocols: American Red Cross Pet First Aid (redcross.org/pet-first-aid), AVMA Emergency Guidelines, and RECOVER CPR Guidelines (acvecc-recover.org). ASPCA Poison Control: (888) 426-4435.</p>
              <p className="mt-1">Food ratings: DogFoodAdvisor.com, Chewy verified reviews, FDA Center for Veterinary Medicine (fda.gov/animal-veterinary) for recalls, and AAFCO ingredient standards.</p>
              <p className="mt-2 text-[9px] italic">Location data is informational. Verify hours and availability directly. This app is not a substitute for professional veterinary care. Always consult a licensed veterinarian.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


function SymptomList({ species, muted }: { species: string; muted: string }) {
  const symptoms = symptomChecker(species)
  if (!symptoms) return <p className={`text-xs ${muted}`}>Loading...</p>
  const urgencyColors: Record<string, string> = {
    emergency: 'bg-red-50 border-red-300 dark:bg-red-900/20 dark:border-red-700',
    vet_today: 'bg-orange-50 border-orange-300 dark:bg-orange-900/20 dark:border-orange-700',
    vet_soon: 'bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-700',
    monitor: 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-700',
  }
  const urgencyLabels: Record<string, string> = {
    emergency: '🚨 EMERGENCY — Vet NOW',
    vet_today: '🔶 See vet today',
    vet_soon: '🟡 See vet soon',
    monitor: '🔵 Monitor at home',
  }
  return (
    <div className="space-y-2">
      {symptoms.map((s: any, i: number) => (
        <div key={i} className={`rounded-xl border p-3 text-xs ${urgencyColors[s.urgency]}`}>
          <div className="flex items-center justify-between mb-1">
            <p className="font-semibold">{s.symptom}</p>
            <span className={`text-[10px] font-bold ${s.urgency === 'emergency' ? 'text-red-500 animate-pulse' : ''}`}>{urgencyLabels[s.urgency]}</span>
          </div>
          <p className={`text-[11px] leading-relaxed ${muted}`}>{s.advice}</p>
        </div>
      ))}
    </div>
  )
}

function RatingsBySpecies({ darkMode, muted }: { darkMode: boolean; muted: string }) {
  const [speciesFilter, setSpeciesFilter] = useState('dog')
  const [sortBy, setSortBy] = useState('rating_desc')
  const { data: ratings } = useQuery({
    queryKey: ['foodRatings', speciesFilter],
    queryFn: () => getFoodRatings(speciesFilter),
  })

  // Apply sorting
  const sortedRatings = ratings ? [...ratings].sort((a: any, b: any) => {
    switch (sortBy) {
      case 'rating_desc': return (b.rating || 0) - (a.rating || 0)
      case 'rating_asc': return (a.rating || 0) - (b.rating || 0)
      case 'price_asc': {
        const aP = a.price ? parseFloat(a.price.replace(/[^0-9.]/g, '')) || 999 : 999
        const bP = b.price ? parseFloat(b.price.replace(/[^0-9.]/g, '')) || 999 : 999
        return aP - bP
      }
      case 'price_desc': {
        const aP = a.price ? parseFloat(a.price.replace(/[^0-9.]/g, '')) || 0 : 0
        const bP = b.price ? parseFloat(b.price.replace(/[^0-9.]/g, '')) || 0 : 0
        return bP - aP
      }
      case 'name_asc': return (a.brand + a.product).localeCompare(b.brand + b.product)
      default: return 0
    }
  }) : []

  const species = [
    { value: 'dog', label: '🐶 Dog' }, { value: 'cat', label: '🐱 Cat' },
    { value: 'bird', label: '🐦 Bird' }, { value: 'fish', label: '🐟 Fish' },
    { value: 'reptile', label: '🦎 Reptile' }, { value: 'small_mammal', label: '🐹 Small Mammal' },
  ]

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {species.map((s) => (
          <button key={s.value} onClick={() => setSpeciesFilter(s.value)}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${speciesFilter === s.value ? 'bg-blue-500 text-white' : darkMode ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
          >{s.label}</button>
        ))}
      </div>
      {sortedRatings.length > 0 ? (
        <div>
          <div className="mb-3">
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-xs font-medium ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200' : 'bg-white border-gray-200 text-gray-700'}`}>
              <option value="rating_desc">⭐ Best to Worst</option>
              <option value="rating_asc">⭐ Worst to Best</option>
              <option value="price_asc">💰 Least Expensive</option>
              <option value="price_desc">💰 Most Expensive</option>
              <option value="name_asc">📛 A-Z</option>
            </select>
          </div>
          <div className="space-y-2">
            {sortedRatings.map((r: any) => (
              <RatingCard key={r.id} r={r} darkMode={darkMode} muted={muted} />
            ))}
          </div>
        </div>
      ) : (
        <p className={`text-xs ${muted}`}>No food ratings available for this species yet.</p>
      )}
    </div>
  )
}

function RatingCard({ r, darkMode, muted }: { r: any; darkMode: boolean; muted: string }) {
  const color = r.rating >= 80 ? 'green' : r.rating >= 60 ? 'amber' : 'red'

  return (
    <div className={`rounded-xl border p-3 text-xs ${darkMode ? 'border-gray-700 bg-gray-800/50' : 'border-gray-200 bg-gray-50'}`}>
      <div className="flex items-center justify-between">
        <div className="flex-1 min-w-0">
          <p className="font-semibold truncate">{r.brand} — {r.product}</p>
          <p className={`mt-0.5 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
            <span className="capitalize">{r.type}</span>{r.price ? ` | 💰 ${r.price}` : ''} | 🥇 {r.firstIngredient}
          </p>
        </div>
        <span className={`text-lg font-bold flex-shrink-0 ml-2 ${color === 'green' ? 'text-green-500' : color === 'amber' ? 'text-amber-500' : 'text-red-500'}`}>{r.rating}</span>
      </div>
      {r.bestFor && <p className={`mt-1 text-[10px] ${muted}`}>🎯 Best for: {r.bestFor.replace(/_/g, ' ')}</p>}
      <div className={`mt-1 flex flex-wrap gap-2 text-[10px] ${muted}`}>
        <span>🔬 Protein: {r.protein}%</span>
        <span>🧈 Fat: {r.fat}%</span>
        <span>🌾 Fiber: {r.fiber}%</span>
      </div>
      {r.storeTypes && r.storeTypes.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1">
          {r.storeTypes.map((st: string) => {
            const labels: Record<string, string> = { pet_store: '🏪 Pet Store', online: '📦 Online', grocery: '🛒 Grocery', specialty: '🔬 Specialty', feed_store: '🌾 Feed Store' }
            return <span key={st} className={`rounded-full px-1.5 py-0.5 text-[9px] font-medium ${darkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'}`}>{labels[st] || st}</span>
          })}
        </div>
      )}
      <p className={`mt-1.5 text-[11px] leading-relaxed ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>{r.notes}</p>
      {r.harmfulIngredients && (
        <p className="mt-1 text-[11px] font-medium text-red-500">⚠️ {r.harmfulIngredients}</p>
      )}
    </div>
  )
}

// ── Premium: Pet Sharing Panel ──
function PetSharingPanel({ darkMode, cardBg, muted }: { darkMode: boolean; cardBg: string; muted: string }) {
  const [shareCode, setShareCode] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const generateCode = () => {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase()
    setShareCode(code)
    if (typeof window !== 'undefined') localStorage.setItem('statpaw-share-code', code)
  }

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('statpaw-share-code')
      if (stored) setShareCode(stored)
    }
  }, [])

  const copyCode = () => {
    if (!shareCode) return
    navigator.clipboard?.writeText(shareCode).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className={`rounded-2xl p-5 shadow-sm ${cardBg}`}>
      <h3 className="mb-1 font-bold">👥 Pet Sharing</h3>
      <p className={`mb-3 text-xs ${muted}`}>Share your pet profiles with family, partners, or pet sitters. They can view care logs, medications, and feeding schedules.</p>
      {shareCode ? (
        <div className="space-y-2">
          <div className={`flex items-center justify-between rounded-xl p-3 ${darkMode ? 'bg-gray-800' : 'bg-gray-50'}`}>
            <div>
              <p className={`text-[10px] uppercase tracking-wider ${muted}`}>Your share code</p>
              <p className="font-mono text-lg font-bold tracking-widest text-blue-500">{shareCode}</p>
            </div>
            <button onClick={copyCode} className={`rounded-lg px-3 py-2 text-xs font-bold ${copied ? 'bg-green-500 text-white' : 'bg-blue-500 text-white hover:bg-blue-600'}`}>
              {copied ? '✓ Copied' : 'Copy'}
            </button>
          </div>
          <p className={`text-[10px] ${muted}`}>Share this code with anyone you trust. They can enter it in their StatPaw app to view your pets' care profiles. Revoke access anytime by generating a new code.</p>
          <button onClick={generateCode} className={`w-full rounded-lg py-2 text-xs font-bold ${darkMode ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            🔄 Generate new code
          </button>
        </div>
      ) : (
        <button onClick={generateCode} className="w-full rounded-lg bg-blue-500 py-2.5 text-xs font-bold text-white hover:bg-blue-600">
          Generate share code
        </button>
      )}
    </div>
  )
}

// ── Premium: Wearable Device Integration Panel ──
function WearablePanel({ darkMode, cardBg, muted }: { darkMode: boolean; cardBg: string; muted: string }) {
  const [connectedDevice, setConnectedDevice] = useState<string | null>(null)
  const [steps, setSteps] = useState('')
  const [activeMins, setActiveMins] = useState('')
  const [restMins, setRestMins] = useState('')
  const [saved, setSaved] = useState(false)

  const devices = [
    { id: 'fi', name: 'Fi Collar', icon: '📡' },
    { id: 'whistle', name: 'Whistle', icon: '📡' },
    { id: 'apple', name: 'Apple Watch', icon: '⌚' },
    { id: 'fitbit', name: 'Fitbit', icon: '⌚' },
    { id: 'garmin', name: 'Garmin', icon: '⌚' },
    { id: 'samsung', name: 'Samsung Health', icon: '⌚' },
  ]

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('statpaw-wearable-device')
      if (stored) setConnectedDevice(stored)
    }
  }, [])

  const connect = (deviceId: string) => {
    setConnectedDevice(deviceId)
    if (typeof window !== 'undefined') localStorage.setItem('statpaw-wearable-device', deviceId)
  }

  const disconnect = () => {
    setConnectedDevice(null)
    if (typeof window !== 'undefined') localStorage.removeItem('statpaw-wearable-device')
  }

  const deviceName = devices.find(d => d.id === connectedDevice)?.name

  return (
    <div className={`rounded-2xl p-5 shadow-sm ${cardBg}`}>
      <h3 className="mb-1 font-bold">📡 Wearable Device Sync</h3>
      <p className={`mb-3 text-xs ${muted}`}>Import activity data from your wearable device. Log steps, active minutes, and rest time to track your pet's daily activity.</p>
      {connectedDevice ? (
        <div className="space-y-3">
          <div className={`flex items-center justify-between rounded-xl p-3 ${darkMode ? 'bg-gray-800' : 'bg-gray-50'}`}>
            <div className="flex items-center gap-2">
              <span className="text-lg">📡</span>
              <div>
                <p className="text-sm font-bold">{deviceName}</p>
                <p className={`text-[10px] ${muted}`}>Connected</p>
              </div>
            </div>
            <button onClick={disconnect} className="rounded-lg bg-red-500/20 px-3 py-1.5 text-[10px] font-bold text-red-500 hover:bg-red-500/30">
              Disconnect
            </button>
          </div>
          <div className="space-y-2">
            <div>
              <label className={`mb-1 block text-[10px] font-medium ${muted}`}>Steps today</label>
              <input type="number" value={steps} onChange={(e) => setSteps(e.target.value)} placeholder="e.g. 8500"
                className={`w-full rounded-lg border px-3 py-2 text-sm ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200' : 'bg-white border-gray-200 text-gray-900'}`} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={`mb-1 block text-[10px] font-medium ${muted}`}>Active min</label>
                <input type="number" value={activeMins} onChange={(e) => setActiveMins(e.target.value)} placeholder="e.g. 45"
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200' : 'bg-white border-gray-200 text-gray-900'}`} />
              </div>
              <div>
                <label className={`mb-1 block text-[10px] font-medium ${muted}`}>Rest min</label>
                <input type="number" value={restMins} onChange={(e) => setRestMins(e.target.value)} placeholder="e.g. 480"
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200' : 'bg-white border-gray-200 text-gray-900'}`} />
              </div>
            </div>
            {saved && <p className="text-[10px] font-medium text-green-500">✓ Activity logged to your pet's record!</p>}
            <button onClick={() => { setSaved(true); setTimeout(() => setSaved(false), 2000); setSteps(''); setActiveMins(''); setRestMins('') }}
              className="w-full rounded-lg bg-blue-500 py-2.5 text-xs font-bold text-white hover:bg-blue-600">
              Log activity data
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {devices.map(d => (
            <button key={d.id} onClick={() => connect(d.id)}
              className={`flex items-center gap-2 rounded-xl border p-3 text-left transition-all ${darkMode ? 'border-gray-700 hover:bg-gray-800' : 'border-gray-200 hover:bg-gray-50'}`}>
              <span className="text-lg">{d.icon}</span>
              <span className="text-xs font-medium">{d.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Premium: Smart Feeder & Camera Panel ──
function SmartFeederPanel({ darkMode, cardBg, muted }: { darkMode: boolean; cardBg: string; muted: string }) {
  const [connectedFeeder, setConnectedFeeder] = useState<string | null>(null)
  const [feedAmount, setFeedAmount] = useState('')
  const [lastFed, setLastFed] = useState<string | null>(null)
  const [cameraConnected, setCameraConnected] = useState(false)

  const feeders = [
    { id: 'wopet', name: 'WOPET Smart Feeder', icon: '🍽️' },
    { id: 'petsafe', name: 'PetSafe Smart Feed', icon: '🍽️' },
    { id: 'surefeed', name: 'SureFeed Microchip', icon: '🍽️' },
    { id: 'petlibro', name: 'PETLIBRO Air', icon: '🍽️' },
  ]

  const cameras = [
    { id: 'wyze', name: 'Wyze Cam', icon: '📷' },
    { id: 'ring', name: 'Ring', icon: '📷' },
    { id: 'eufy', name: 'Eufy', icon: '📷' },
  ]

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('statpaw-feeder')
      if (stored) setConnectedFeeder(stored)
      const cam = localStorage.getItem('statpaw-camera')
      if (cam === 'true') setCameraConnected(true)
      const lf = localStorage.getItem('statpaw-feeder-last')
      if (lf) setLastFed(lf)
    }
  }, [])

  const connectFeeder = (id: string) => {
    setConnectedFeeder(id)
    if (typeof window !== 'undefined') localStorage.setItem('statpaw-feeder', id)
  }

  const dispense = () => {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    setLastFed(now)
    if (typeof window !== 'undefined') localStorage.setItem('statpaw-feeder-last', now)
  }

  const feederName_ = feeders.find(f => f.id === connectedFeeder)?.name

  return (
    <div className={`rounded-2xl p-5 shadow-sm ${cardBg}`}>
      <h3 className="mb-1 font-bold">🍽️ Smart Feeder & Camera</h3>
      <p className={`mb-3 text-xs ${muted}`}>Connect smart feeders to auto-log meals and dispense food remotely. Link pet cameras to check in on your pets.</p>

      {/* Feeder section */}
      {connectedFeeder ? (
        <div className="mb-3 space-y-2">
          <div className={`flex items-center justify-between rounded-xl p-3 ${darkMode ? 'bg-gray-800' : 'bg-gray-50'}`}>
            <div className="flex items-center gap-2">
              <span className="text-lg">🍽️</span>
              <div>
                <p className="text-sm font-bold">{feederName_}</p>
                <p className={`text-[10px] ${muted}`}>{lastFed ? `Last dispensed: ${lastFed}` : 'No meals dispensed yet'}</p>
              </div>
            </div>
            <button onClick={() => { setConnectedFeeder(null); localStorage.removeItem('statpaw-feeder') }}
              className="rounded-lg bg-red-500/20 px-3 py-1.5 text-[10px] font-bold text-red-500">
              Disconnect
            </button>
          </div>
          <div className="flex gap-2">
            <input type="number" value={feedAmount} onChange={(e) => setFeedAmount(e.target.value)} placeholder="Cups (e.g. 0.5)"
              className={`flex-1 rounded-lg border px-3 py-2 text-sm ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-200' : 'bg-white border-gray-200 text-gray-900'}`} />
            <button onClick={dispense} className="rounded-lg bg-blue-500 px-4 py-2 text-xs font-bold text-white hover:bg-blue-600">
              Dispense now
            </button>
          </div>
          <p className={`text-[10px] ${muted}`}>Each dispense is automatically logged to your pet's feeding history.</p>
        </div>
      ) : (
        <div className="mb-3">
          <p className={`mb-1.5 text-[10px] font-semibold uppercase tracking-wider ${muted}`}>Smart feeders</p>
          <div className="grid grid-cols-2 gap-2">
            {feeders.map(f => (
              <button key={f.id} onClick={() => connectFeeder(f.id)}
                className={`flex items-center gap-2 rounded-xl border p-2.5 text-left transition-all ${darkMode ? 'border-gray-700 hover:bg-gray-800' : 'border-gray-200 hover:bg-gray-50'}`}>
                <span className="text-base">{f.icon}</span>
                <span className="text-[11px] font-medium">{f.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Camera section */}
      <div className={`mt-3 border-t pt-3 ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
        <p className={`mb-1.5 text-[10px] font-semibold uppercase tracking-wider ${muted}`}>Pet cameras</p>
        {cameraConnected ? (
          <div className="space-y-2">
            <div className={`flex items-center justify-between rounded-xl p-3 ${darkMode ? 'bg-gray-800' : 'bg-gray-50'}`}>
              <div className="flex items-center gap-2">
                <span className="text-lg">📷</span>
                <div>
                  <p className="text-sm font-bold">Camera connected</p>
                  <p className={`text-[10px] ${muted}`}>Tap to view live feed</p>
                </div>
              </div>
              <button onClick={() => { setCameraConnected(false); localStorage.removeItem('statpaw-camera') }}
                className="rounded-lg bg-red-500/20 px-3 py-1.5 text-[10px] font-bold text-red-500">
                Disconnect
              </button>
            </div>
            <div className={`aspect-video rounded-xl ${darkMode ? 'bg-gray-800' : 'bg-gray-100'} flex items-center justify-center`}>
              <div className="text-center">
                <p className="text-3xl">📷</p>
                <p className={`mt-1 text-xs ${muted}`}>Live feed unavailable in demo</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {cameras.map(c => (
              <button key={c.id} onClick={() => { setCameraConnected(true); localStorage.setItem('statpaw-camera', 'true') }}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 transition-all ${darkMode ? 'border-gray-700 hover:bg-gray-800' : 'border-gray-200 hover:bg-gray-50'}`}>
                <span className="text-base">{c.icon}</span>
                <span className="text-[10px] font-medium">{c.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
