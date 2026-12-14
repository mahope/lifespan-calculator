import React from 'react';
import PageShell from '../components/PageShell';
import SectionHeader from '../components/SectionHeader';
import AnswerFirst from '../components/AnswerFirst';
import { answerFirst } from '../utils/answerFirst';
import { LIFE_TABLE_META } from '../utils/lifeTableDK';
import { restlevetidRoute } from '../lib/restlevetidSlug.js';

const DanmarkPage = () => (
  <PageShell
    route="/levetid-beregner-danmark"
    title="Gennemsnitlig levealder i Danmark"
    subtitle="Middellevetid for mænd og kvinder ifølge Danmarks Statistik"
  >
    <AnswerFirst text={answerFirst.danmark()} linkText="Beregn din egen levetid i levetidsberegneren" />

    <section className="card">
      <SectionHeader level={2} title="Hvad fortæller middellevetiden?" />
      <div className="card-content prose-page">
        <p>
          Middellevetiden ved fødslen er det antal år, en nyfødt i gennemsnit ville leve,
          hvis dødeligheden ved hver alder forblev som i den målte periode. Ændrer
          dødeligheden sig over tid, kan den faktiske levealder for de børn, der fødes
          i perioden, blive højere eller lavere.
        </p>
        <p>
          Kilde til de danske tal: <a href={LIFE_TABLE_META.sourceUrl} className="link">Danmarks Statistik</a>{' '}
          (tabel HISB8, {LIFE_TABLE_META.period}), offentliggjort {LIFE_TABLE_META.tableUpdated.slice(0, 10)} og hentet{' '}
          {LIFE_TABLE_META.retrieved}.
        </p>
      </div>
    </section>

    <section className="card">
      <SectionHeader level={2} title="Hvor mange år har man tilbage ved en bestemt alder?" />
      <div className="card-content prose-page">
        <p>
          Restlevetid er det gennemsnitlige antal år tilbage for personer, der allerede har nået
          en bestemt alder. Læg restlevetiden til den alder for at få den statistisk forventede
          levealder. Det giver et andet resultat end at trække din alder fra middellevetiden
          ved fødslen, som også omfatter dødsfald før din alder.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          {[29, 30].flatMap((age) =>
            ['mand', 'kvinde'].map((sex) => (
              <li key={restlevetidRoute(age, sex)}>
                <a href={restlevetidRoute(age, sex)} className="link">Restlevetid for en {age}-årig {sex}</a>
              </li>
            )),
          )}
        </ul>
        <p>
          Find andre aldre i <a href="/restlevetid" className="link">tabellen over restlevetid efter alder og køn</a>,
          eller se <a href="/hvor-lang-tid-har-jeg-tilbage" className="link">hvordan du beregner din egen restlevetid</a>.
        </p>
      </div>
    </section>

    <section className="card">
      <SectionHeader level={2} title="Levealder i kommunerne" />
      <div className="card-content prose-page">
        <p>
          Sammenlign <a href="/forventet-levealder" className="link">middellevetiden ved fødslen i danske kommuner</a>{' '}
          eller læs om <a href="/livsstil-og-levetid" className="link">sammenhængen mellem livsstil og levetid</a>.
        </p>
      </div>
    </section>
  </PageShell>
);

export default DanmarkPage;
