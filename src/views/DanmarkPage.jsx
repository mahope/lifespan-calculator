import React from 'react';
import { fmtYears, restlevetidFacts, restlevetidRoute } from '../lib/pseo.js';
import PageShell from '../components/PageShell';
import SectionHeader from '../components/SectionHeader';
import AnswerFirst from '../components/AnswerFirst';
import { answerFirst } from '../utils/answerFirst';
import { LIFE_TABLE_META } from '../utils/lifeTableDK';
import { countryTableRetrieved, lifeExpectancyData as le } from '../utils/lifeExpectancyData';

const Rows = ({ rows }) => (
  <dl>
    {rows.map(([label, value]) => (
      <div key={label} className="flex items-baseline justify-between gap-4 border-b py-2.5">
        <dt className="text-muted-foreground">{label}</dt>
        <dd className="fig shrink-0 text-xl font-semibold">{value}</dd>
      </div>
    ))}
  </dl>
);

const examples = [
  [29, 'mand'],
  [29, 'kvinde'],
  [30, 'mand'],
  [30, 'kvinde'],
  [47, 'mand'],
  [47, 'kvinde'],
  [48, 'mand'],
  [48, 'kvinde'],
];

const DanmarkPage = () => (
  <PageShell
    route="/levetid-beregner-danmark"
    title="Gennemsnitlig levealder i Danmark"
    subtitle="Middellevetid for mænd og kvinder ifølge Danmarks Statistik"
  >
    <AnswerFirst text={answerFirst.danmark()} linkText="Beregn din egen levetid i levetidsberegneren" />

    <section className="card">
      <SectionHeader level={2} title="Levetid i Danmark" />
      <div className="card-content space-y-8">
        <p className="prose-page">
          Tallene her er den danske middellevetid fra Danmarks Statistiks dødelighedstavler
          (tabel HISB8, {LIFE_TABLE_META.period}). Det er de samme tavler, som levetidsberegneren bruger.{' '}
          <a className="link" href={LIFE_TABLE_META.sourceUrl}>Hent de danske tal hos Danmarks Statistik</a>{' '}
          (offentliggjort {LIFE_TABLE_META.tableUpdated.slice(0, 10)}, hentet {LIFE_TABLE_META.retrieved}).
          Tallene for nabolandene er fra{' '}
          <a className="link" href="https://ec.europa.eu/eurostat/databrowser/view/demo_mlexpec/default/table">Eurostat</a> (hentet {countryTableRetrieved}).
        </p>
        <p className="prose-page">
          Middellevetiden ved fødslen er det antal år, en nyfødt i gennemsnit ville leve, hvis dødeligheden
          ved hver alder forblev som i den målte periode. Ændrer dødeligheden sig over tid, kan den faktiske
          levealder for de børn, der fødes i perioden, blive højere eller lavere.
        </p>
        <div className="grid gap-x-12 gap-y-8 md:grid-cols-2">
          <div>
            <h3 className="fig mb-2 text-lg font-semibold">Danske tal ved fødslen ({le.Denmark.year})</h3>
            <Rows
              rows={[
                ['Kvinder:', `${fmtYears(le.Denmark.female)} år`],
                ['Mænd:', `${fmtYears(le.Denmark.male)} år`],
                ['Gennemsnit af mænd og kvinder (beregnet):', `${fmtYears((le.Denmark.male + le.Denmark.female) / 2)} år`],
              ]}
            />
          </div>
          <div>
            <h3 className="fig mb-2 text-lg font-semibold">Sammenligning med nabolande</h3>
            <Rows
              rows={[
                [`Sverige (${le.Sweden.year}):`, `${fmtYears(le.Sweden.total)} år`],
                [`Norge (${le.Norway.year}):`, `${fmtYears(le.Norway.total)} år`],
                [`Finland (${le.Finland.year}):`, `${fmtYears(le.Finland.total)} år`],
              ]}
            />
          </div>
        </div>
      </div>
    </section>

    <section className="card">
      <SectionHeader level={2} title="Regionale forskelle i Danmark" />
      <div className="card-content space-y-6">
        <p className="prose-page">
          <a className="link" href="/forventet-levealder">Sammenlign levealderen i danske kommuner</a>.
          Tabellen viser middellevetiden ved fødslen for de kommuner, hvor der er tal.
          Læs også om <a className="link" href="/livsstil-og-levetid">sammenhængen mellem livsstil og levetid</a>.
        </p>
      </div>
    </section>

    <section className="card">
      <SectionHeader level={2} title="Fra gennemsnit til dit eget tal" />
      <div className="card-content prose-page">
        <p>
          <a className="link" href="/hvor-lang-tid-har-jeg-tilbage">Hvor lang tid har jeg tilbage?</a>{' '}
          Se, hvorfor beregningen tager udgangspunkt i den alder, du allerede har nået.
        </p>
        <p>
          Restlevetid er det gennemsnitlige antal år tilbage for personer, der allerede har nået
          en bestemt alder. Læg restlevetiden til den alder for at få den statistisk forventede
          levealder. Det giver et andet resultat end at trække din alder fra middellevetiden
          ved fødslen, som også omfatter dødsfald før din alder.
        </p>
        <p>
          Her kan du sammenligne restlevetid og forventet alder. Følg linket for at se, hvor stor en
          andel der når de næste runde fødselsdage ifølge HISB8 ({LIFE_TABLE_META.period}).
        </p>
        <ul className="list-disc space-y-2 pl-5">
          {examples.map(([age, sex]) => {
            const facts = restlevetidFacts(age, sex);
            const url = restlevetidRoute(age, sex);
            return (
              <li key={url}>
                <a className="link" href={url}>{age}-årig {sex}</a>: {fmtYears(facts.e)} år tilbage,
                forventet alder {fmtYears(facts.expectedAge)} år.
              </li>
            );
          })}
        </ul>
        <p>
          Find andre aldre i <a className="link" href="/restlevetid">tabellen over restlevetid efter alder og køn</a>.
        </p>
        <p>
          <a href="/" className="btn btn-primary">Beregn din levetid ud fra danske tal</a>
        </p>
      </div>
    </section>
  </PageShell>
);

export default DanmarkPage;
