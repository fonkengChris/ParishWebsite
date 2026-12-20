/**
 * The structure of the Mass for the Order of the Mass page: each form's parts and steps,
 * in order. A step can open to a dialogue (priest and people) or a prayer, whose English
 * and Latin texts are in massData.ts under the given key.
 */
export type MassFormId = 'ordinary' | 'missal1962';

export interface MassStep {
  title: string;
  /** Key into the form's dialogues (priest and people). */
  dialogue?: string;
  /** Key into the form's prayers. */
  prayer?: string;
}

export interface MassPart {
  title: string;
  intro?: string;
  /** A rubric: what happens / what the people do. */
  rubric?: string;
  steps: MassStep[];
}

export interface MassForm {
  id: MassFormId;
  label: string;
  short: string;
  description: string;
  parts: MassPart[];
}

export const MASS_FORMS: MassForm[] = [
  {
    id: 'ordinary',
    label: 'The Roman Missal',
    short: 'Roman Missal',
    description:
      'The Mass as revised after the Second Vatican Council, celebrated in parishes throughout the world.',
    parts: [
      {
        title: 'The Introductory Rites',
        intro:
          'The Introductory Rites help the faithful come together as one, establish communion and prepare themselves to listen to the Word of God and to celebrate the Eucharist worthily.',
        rubric: 'All stand. The Priest approaches the altar with the ministers and venerates it while the Entrance Song is sung.',
        steps: [
          { title: 'Sign of the Cross & Greeting', dialogue: 'Greeting' },
          { title: 'Penitential Act', dialogue: 'Penitential Act' },
          { title: 'Kyrie Eleison (Lord, have mercy)', prayer: 'Kyrie' },
          { title: 'The Gloria (on Sundays and solemnities)', prayer: 'Gloria' },
          { title: 'The Collect (Opening Prayer)' },
        ],
      },
      {
        title: 'The Liturgy of the Word',
        intro:
          'By hearing the word proclaimed in worship, the faithful again enter into the unending dialogue between God and the covenant people, a dialogue sealed in the sharing of the Eucharistic food and drink.',
        steps: [
          { title: 'First Reading' },
          { title: 'Psalm' },
          { title: 'Second Reading (on Sundays and certain other days)' },
          { title: 'Gospel', dialogue: 'Gospel Acclamation' },
          { title: 'The Homily' },
          { title: 'The Creed (on Sundays and solemnities)', prayer: 'Creed' },
          { title: 'The Prayer of the Faithful' },
        ],
      },
      {
        title: 'The Liturgy of the Eucharist',
        intro:
          'For Catholics, the Eucharist is the source and summit of the whole Christian life. It is the vital centre of all that the Church is and does, because at its heart is the real presence of the crucified, risen and glorified Lord, continuing and making available his saving work among us.',
        steps: [
          { title: 'Preparation of the Altar and Gifts (during the Offertory Song)' },
          { title: 'Prayer over the Offerings' },
          { title: 'The Eucharistic Prayer (Preface Dialogue)', dialogue: 'Preface Dialogue' },
          { title: 'Sanctus (Holy, Holy, Holy)', prayer: 'Sanctus' },
          { title: 'Memorial Acclamation', dialogue: 'Memorial Acclamation' },
          { title: "The Lord's Prayer", prayer: 'Our Father' },
          { title: 'Sign of Peace', dialogue: 'Sign of Peace' },
          { title: 'Breaking of the Bread (Agnus Dei, Lamb of God)', prayer: 'Agnus Dei' },
          { title: 'Invitation to Communion' },
          { title: 'Communion' },
          { title: 'Prayer after Communion' },
        ],
      },
      {
        title: 'The Concluding Rites',
        intro: 'The Concluding Rites send the people forth to put into effect in their lives what they have received.',
        steps: [
          { title: 'Blessing', prayer: 'Final Blessing' },
          { title: 'Dismissal', dialogue: 'Dismissal' },
        ],
      },
    ],
  },
  {
    id: 'missal1962',
    label: 'The 1962 Missal',
    short: '1962 Missal',
    description:
      'The Roman Missal of 1962, before the revisions that followed the Second Vatican Council, often called the Traditional Latin Mass. It is celebrated only where the diocesan bishop permits.',
    parts: [
      {
        title: 'The Mass of the Catechumens',
        steps: [
          { title: 'Sign of the Cross', dialogue: 'Greeting' },
          { title: 'Prayers at the Foot of the Altar' },
          { title: 'Confiteor', dialogue: 'Confiteor' },
          { title: 'Introit' },
          { title: 'Kyrie Eleison', prayer: 'Kyrie' },
          { title: 'Gloria in Excelsis Deo', prayer: 'Gloria' },
          { title: 'Collect (Opening Prayer)' },
          { title: 'Epistle (First Reading)' },
          { title: 'Gradual and Alleluia (or Tract)' },
          { title: 'Gospel', dialogue: 'Gospel' },
          { title: 'Homily' },
          { title: 'Credo (Creed)', prayer: 'Credo' },
        ],
      },
      {
        title: 'The Mass of the Faithful',
        steps: [
          { title: 'Offertory' },
          { title: 'Offertory Prayers' },
          { title: 'Secret (Prayer over the Offerings)' },
          { title: 'Preface', dialogue: 'Preface' },
          { title: 'Sanctus', prayer: 'Sanctus' },
          { title: 'Canon of the Mass (Eucharistic Prayer)' },
          { title: 'Pater Noster (Our Father)', prayer: 'Pater Noster' },
          { title: 'Agnus Dei', prayer: 'Agnus Dei' },
          { title: 'Pax Domini', dialogue: 'Pax Domini' },
          { title: 'Communion' },
          { title: 'Postcommunion (Prayer after Communion)' },
          { title: 'Ite, Missa Est', dialogue: 'Ite Missa Est' },
          { title: 'Blessing', prayer: 'Blessing' },
          { title: 'Last Gospel (Prologue of John)', prayer: 'Last Gospel' },
        ],
      },
    ],
  },
];
