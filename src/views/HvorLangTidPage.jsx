import React from 'react';
import PageShell from '../components/PageShell';
import SectionHeader from '../components/SectionHeader';
import AnswerFirst from '../components/AnswerFirst';
import { answerFirst } from '../utils/answerFirst';
import { fmtYears, restlevetidFacts, restlevetidRoute } from '../lib/pseo.js';
import { LIFE_TABLE_META } from '../utils/lifeTableDK';

const at40 = restlevetidFacts(40, 'mand');
const at60 = restlevetidFacts(60, 'mand');

const HvorLangTidPage = () => (
  <PageShell
    route="/hvor-lang-tid-har-jeg-tilbage"
    title="Hvor lang tid har jeg tilbage?"
    subtitle="Se, hvor mange år mænd og kvinder på din alder i gennemsnit har tilbage"
  >
    <AnswerFirst text={answerFirst.hvorLangTid()} linkText="Se din egen restlevetid i levetidsberegneren" />

    <section className="card">
      <SectionHeader level={2} title="Hvor mange år har jeg tilbage?" />
      <div className="card-content prose-page">
        <p>
          Find din alder i <a className="link" href="/restlevetid">tabellen over restlevetid</a>, og læs tallet
          i kolonnen for dit køn. Tallet viser, hvor mange år personer på din alder i gennemsnit har tilbage,
          hvis dødeligheden for hver alder bliver ved med at være som i {at40.period}.
        </p>
        <p>
          En <a className="link" href={restlevetidRoute(40, 'mand')}>40-årig mand</a> har for eksempel
          {' '}{fmtYears(at40.e)} år tilbage i gennemsnit. Lægger du hans alder til, får du den forventede
          alder ved død på {fmtYears(at40.expectedAge)} år.
        </p>
        <p>
          Kilde: <a className="link" href={LIFE_TABLE_META.sourceUrl}>Danmarks Statistik, HISB8</a>,
          hentet {at40.retrieved}.
        </p>
      </div>
    </section>

    <section className="card">
      <SectionHeader level={2} title="Hvorfor kan du ikke bare trække din alder fra middellevetiden?" />
      <div className="card-content prose-page">
        <p>
          Tallene for <a className="link" href="/levetid-beregner-danmark">levealder i Danmark</a> tager
          udgangspunkt i nyfødte. Har du allerede fejret din 60-års fødselsdag, har du passeret de risici,
          der indgår i gennemsnittet for de første 60 år.
        </p>
        <p>
          Derfor er den forventede alder ved død for en{' '}
          <a className="link" href={restlevetidRoute(60, 'mand')}>60-årig mand</a> nu {fmtYears(at60.expectedAge)} år.
          Det er højere end for den 40-årige i samme tabel, selv om den 60-årige har færre år tilbage.
        </p>
        <p>
          Gennemsnittet kan ikke fortælle, hvor længe netop du lever. På alderssiderne kan du også se,
          hvor stor en andel af dine jævnaldrende der ifølge tabellen når forskellige fødselsdage.
        </p>
        <p>
          <a href="/" className="btn btn-primary">Beregn din restlevetid i levetidsberegneren</a>
        </p>
      </div>
    </section>
  </PageShell>
);

export default HvorLangTidPage;
