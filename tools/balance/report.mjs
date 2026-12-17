// Generate the local runbook from the checked-in evidence. The interpretation
// belongs in each game's docs/Balance-Findings.md and is never overwritten here.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import * as g from './game.mjs';
const file=path=>new URL('../../'+path,import.meta.url);
const read=path=>JSON.parse(readFileSync(file(path)));
const report=suffix=>read('docs/balance/'+g.game+suffix+'.json');
const notation={
  MIDAS:'Read from the right. UA31 adds one layer to A3 for U. A leading B, F or N buys a privilege. Support keeps the top name. A dash passes. The base goal increases by 6, 3 or 2 respectively for each privilege taken.',
  ATLAS:'Uppercase integrates a city or opens an office. Lowercase delegates. A plus resumes, @ expedites and a dash waits. The effective priority is explicit each period. A bare action uses Pressure, `:age` uses Age and `:A` protects A.',
  ARGUS:'Two site letters direct a boat. Two guild letters transfer one pledge. Two dots wait. In the evidence, 0, 1, 2 and 3 mean U, V, W and independent or vacant.',
  THEMIS:'L, R and T mean Levy, Relief and Transfer. The digit counts shifts. A single order includes both replies. Arrival indices 0–5 refer to A–F. Use initial(scenario) to include the two founding writs.',
  DAEDALUS:'The f prefix sets the raw order and s sets the split. E or F installs storage. A dash holds. Refiling the current setting also holds. Day 24 resolves both final deliveries. The offsets phase and phaseF refer to E and F respectively.'
};
const extra={
  MIDAS:'Run `npm run patronage` for privilege removal, concession counts, the original calendars with repaired orders and the effect of changing a rival’s reply. Search tries each district as a potential concession. The repair favors the same district, signatory, building number, quantity and privilege, in that order. It never introduces a new privilege or inspects future outcomes.',
  ATLAS:'Run `npm run priority` to vary the current priority through the next review. Run `npm run recipe` before validation to refresh the affordability-aware comparison. The rotation command isolates changes to the opening roll at the lesson target with original specialties.',
  ARGUS:'Run `npm run openings` before rebuilding the catalog. The catalog also checks forced waits after periods 6, 10, 14 and 17. `npm run quiet` repeats that full check. Use `npm run freeze` to compare a single frozen pledge with the adopted slate cap. The detour scores 72 under the individual freeze, enough for the lesson.',
  THEMIS:'Use `npm run exact -- 0 1 2 3 4` for exact counts, one JSON object per seed. Equal positions share a suffix calculation while all prefix multiplicities survive. The habits, inheritance and surges commands isolate tie breaks, the two founding orders and a controlled family of 720 surge calendars.',
  DAEDALUS:'Run `npm run openings` before `npm run decisions`. Compare one plan per calendar pair with `npm run clocks`. The phase command uses the original synchronized clocks as a control. The counterexample command checks the 20,020 synchronized boards for a universal plan within two replacements. A miss on that subset suffices to rule out a universal plan in this neighborhood.'
};
const trials={
  MIDAS:'Try the rescue and concession decisions',
  ATLAS:'Check the 13-card roll at phone width'
};
function field(){
  if(trials[g.game])return trials[g.game]+' in [the offline trial](playtest.html). Regenerate it and the paper cards with `npm run cards`. Save responses after four predictions. Use `npm run results -- session1.json session2.json` with one export per session to summarize accuracy, errors at confidence 4–5, median seconds and card inspections. Keep personal responses outside this repository.';
  if(g.game==='DAEDALUS')return 'Open [the paired three-day trial](playtest.html) before reading the explanation. Use `npm run playtest` to refresh all six embedded cases from seed zero.';
  return 'Use `npm run predict` for the simpler rival comparison. Regenerate [the blind cards](FORECAST.md), [optional aid](AID.md) and facilitator key with `npm run cards`. Hide the key until all predictions are recorded.';
}
export function render(){
  const id=g.game;
  const b=report(''),s=report('-stress'),v=report('-validation'),shelf=read('scenarios.json');
  if([b,s,v].some(x=>x.version!==g.rulesVersion) || shelf.rules!==g.rulesVersion)throw Error('Refresh the evidence');
  const held=s.strict.heldOut;
  const full=['MIDAS','ARGUS'].includes(id),key=full?'-certified':'-cover';
  const audit=report(key);
  const count=full?audit.standard:(audit.verified??audit.replayed);
  const population=g.catalogSize.toLocaleString('en-US');
  const command=full?'audit':'cover';
  const study={
    ATLAS:'Run `npm run bench` to remove Age and to silence frontier judges one at a time. The six proof files are indexed by founding dates. The cover command replays all of them. The much slower rebuild command searches from scratch and writes a separate report.',
    THEMIS:'The cover command rebuilds a solution for every calendar, reusing only identical prefixes. It also computes a first-round bound for the previous founding orders.',
    ARGUS:'Use `npm run straits` for all nine treatments, `npm run straits -- --check` to replay, `npm run depth` for the first 16 boards and `npm run automatic` to look further for no-booking wins. Try `npm run winter -- single 0 FGQ` to book just one guild.',
    MIDAS:'Use `npm run alternatives` for fresh searches with restricted privileges, a four-district objective and the founder comparison.',
    DAEDALUS:'Use `npm run head` to test both draw orders and inspect the full-production bound. The cover command builds a per-clock dictionary and replays a Standard route on each seed.'
  };
  const play=shelf.boards;
  const doc=readFileSync(file('DESIGN.md'),'utf8');
  const goal=doc.split('\n').find(x=>x.startsWith('Lesson '));
  if(!goal)throw Error('No objective line in DESIGN.md');
  const rows=b.reports.map(r=>[r.seed,r.retry?'opening '+r.retry.opening+' at '+r.retry.width:'pooled',
    r.found,r.structuralPlans,r.firstOrders.length,r.checkpointStates,r.terminalStates]);
  const mode=g.follow?'the policy that waits for funds':g.repair?'the repaired plan':'the selected script';
  const kit=id==='MIDAS'?' With the five sibling checkouts present, `npm run kit` compares shared files and locks. Edit the source named in the lock, review local differences, then use `npm run kit -- --write` here to distribute only the listed modules and refresh hashes.':'';
  return [
    '# '+id+' · Scenario checks under rules '+g.rulesVersion,
    '[Rules](DESIGN.md) · [What the results mean](docs/Balance-Findings.md) · [Recorded runs](docs/balance/)',
    '## Provisional targets',
    goal,
    'All additional victory tests still apply. The [trial set](scenarios.json) uses '+play.length+' of '+g.catalogSize.toLocaleString('en-US')+' possible generator inputs. Each has two [verified routes](docs/balance/'+id+'-routes.json) with different opening orders and different positions at turn '+g.checkpoint+'. In this set '+play.filter(x=>x.distinctionVerified).length+' boards have a recorded Distinction route. An unverified medal can still be possible.',
    '## Generated campaigns',
    'A legal Standard route was verified for **'+count.toLocaleString('en-US')+' of '+population+'** inputs. See [the full result](docs/balance/'+id+key+'.json). The 12 training fixtures serve a different purpose. The full check includes every seed, even when a particular strategy makes it easy.',
    'Use `npm run deal -- 0` with any seed in range. The dealer checks the exact board and withholds the solution. A verified Distinction is sufficient evidence to offer it. A missing medal is inconclusive. A failed check never replaces a requested seed. Run `npm run '+command+'` for the full catalogue.'+(full?'':' The separate `npm run audit` stores the 480 evaluation routes.'),
    study[id],
    ...(['MIDAS','ARGUS','THEMIS'].includes(id)?['Try [reading a rival](rival.html) with a fresh player. Keep the [paper key](READING.md) aside. Use `npm run reading` to regenerate both cases. The two motives are an experiment. Published scores use the usual rivals.']:[]),
    '## Reproduce the checks',
    'Use Node 20 or later with npm. No dependency installation is needed. Run from this repository’s root.',
    ['```sh','npm test','npm run balance','npm run balance -- --start=0 --count=5 --width=48 --json=docs/balance/'+id+'.json',
      'npm run --silent stress > docs/balance/'+id+'-stress.json','npm run --silent transfer > docs/balance/'+id+'-transfer.json',
      ...(g.follow?['npm run --silent recipe > docs/balance/ATLAS-recipe.json']:[]),
      ...(['ARGUS','DAEDALUS'].includes(id)?['npm run --silent openings > docs/balance/'+id+'-openings.json']:[]),
      'npm run --silent validation > docs/balance/'+id+'-validation.json','npm run catalog','npm run report','npm test','```'].join('\n'),
    extra[id],
    '## Search results',
    ['| Seed | Search | Wins | Structural lines | First orders | Checkpoint positions | Final positions |','|---|---|---:|---:|---:|---:|---:|',...rows.map(row=>'| '+row.join(' | ')+' |')].join('\n'),
    'The pooled beam keeps up to '+b.params.width+' states per pass and reserves some space for different starts. It merges equivalent positions and counts one final outcome per retained prefix and final position. It replays every reported victory. Structural lines ignore priority suffixes. If a pooled search misses every win, the report shows the first successful opening-specific retry alone. All these counts are lower bounds. A search miss leaves the board unresolved.',
    '## Can a plan travel?',
    'Choose a script on seeds 0–47 from the reference and comparison pool and try up to four single-order improvements. The strict script on '+held.total+' other boards produced **'+held.wins+' wins**, '+held.losses+' losses and '+held.illegal+' illegal continuations. The transfer command evaluates the whole comparison pool and all three targets. Looking for the best script after scoring that pool is exploratory.',
    'Each run uses the same deterministic shuffle of the remaining seeds, skipping the first block of 480 and evaluating the next 480. These are held out from script selection. Generator tuning used repeated comparisons. This is a development benchmark. Pass `-- --full` to stress or transfer to include every seed outside training. Large catalogs can be expensive.',
    'Independent searches verified wins on '+v.verified+' of the first '+v.checked+' evaluation boards. On those boards '+mode+' produced '+v.wins+' wins, '+v.legalLosses+' losses and '+v.illegal+' illegal continuations. The [independent lines](docs/balance/'+id+'-validation.json) let a reviewer replay an alternative when a script fails. The full catalogue audit above checks existence separately.',
    '## First play',
    field(),
    '## Reading the results',
    notation[id],
    'These are machine trials. Keep the keys and winning routes away from participants. The archived five-game PDF predates these rules.',
    '## Maintaining the tools',
    'Each checkout runs offline. Tests check the shared modules against [their pinned hashes](tools/balance/kit-lock.json). The source for the common search and report code lives in MIDAS. ARGUS maintains the matched opening and rival probes. Local rules and findings remain game-specific.'+kit
  ].join('\n\n')+'\n';
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))writeFileSync(file('BALANCE.md'),render());
