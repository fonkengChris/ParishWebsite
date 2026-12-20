export interface ConfessionStep {
  number: number;
  title: string;
  description: string;
}

export interface ConfessionPrayer {
  title: string;
  english: string;
  latin?: string;
}

export const confessionSteps: ConfessionStep[] = [
  {
    number: 1,
    title: 'Examination of Conscience',
    description: 'Before going to confession, take time to prayerfully examine your conscience. Reflect on your thoughts, words, and actions since your last confession. Consider the Ten Commandments and the teachings of the Church.'
  },
  {
    number: 2,
    title: 'Enter the Confessional',
    description: 'Enter the confessional or reconciliation room. You may choose to confess face-to-face or behind a screen. Both are valid forms of the sacrament.'
  },
  {
    number: 3,
    title: 'Begin with the Sign of the Cross',
    description: 'Make the Sign of the Cross. The priest will also make the Sign of the Cross and may say: "May God, who has enlightened every heart, help you to know your sins and trust in his mercy."'
  },
  {
    number: 4,
    title: 'Confess Your Sins',
    description: 'Confess your sins clearly and honestly. Begin by saying how long it has been since your last confession, then confess all mortal sins (sins that are grave matter, committed with full knowledge, and with deliberate consent). You may also confess venial sins. Be specific but brief.'
  },
  {
    number: 5,
    title: 'Listen to the Priest\'s Counsel',
    description: 'The priest may offer you spiritual advice and guidance. Listen attentively to his counsel.'
  },
  {
    number: 6,
    title: 'Receive Your Penance',
    description: 'The priest will assign you a penance, which is usually prayers or acts of charity. This penance helps to repair the harm caused by sin and strengthens your resolve to avoid sin in the future.'
  },
  {
    number: 7,
    title: 'Pray the Act of Contrition',
    description: 'Pray the Act of Contrition, expressing your sorrow for your sins and your resolve to sin no more. You may use your own words or a traditional formula.'
  },
  {
    number: 8,
    title: 'Receive Absolution',
    description: 'The priest will extend his hands over your head (or at least extend his right hand) and pray the prayer of absolution. Through this prayer, God grants you forgiveness of your sins through the ministry of the Church.'
  },
  {
    number: 9,
    title: 'Give Thanks',
    description: 'After receiving absolution, thank God for His mercy and forgiveness. The priest may say: "Give thanks to the Lord, for He is good." You respond: "His mercy endures forever."'
  },
  {
    number: 10,
    title: 'Complete Your Penance',
    description: 'After leaving the confessional, complete the penance assigned by the priest as soon as possible. This is an important part of the sacrament.'
  }
];

export const confessionPrayers: Record<string, ConfessionPrayer> = {
  'Act of Contrition (Traditional)': {
    title: 'Act of Contrition (Traditional)',
    english: 'O my God, I am heartily sorry for having offended Thee, and I detest all my sins because of thy just punishments, but most of all because they offend Thee, my God, who art all good and deserving of all my love. I firmly resolve, with the help of Thy grace, to sin no more and to avoid the near occasion of sin. Amen.',
    latin: 'Deus meus, ex toto corde paenitet me omnium meorum peccatorum, eaque detestor, quia peccando, non solum poenas a te iuste statutas promeritus sum, sed praesertim quia offendi te, summum bonum, ac dignum qui super omnia diligaris. Ideo firmiter propono, adiuvante gratia tua, de cetero me non peccaturum peccandique occasiones proximas fugiturum. Amen.'
  },
  'Act of Contrition (Modern)': {
    title: 'Act of Contrition (Modern)',
    english: 'My God, I am sorry for my sins with all my heart. In choosing to do wrong and failing to do good, I have sinned against You whom I should love above all things. I firmly intend, with Your help, to do penance, to sin no more, and to avoid whatever leads me to sin. Our Savior Jesus Christ suffered and died for us. In His name, my God, have mercy. Amen.'
  },
  'Prayer Before Confession': {
    title: 'Prayer Before Confession',
    english: 'Come, Holy Spirit, into my soul. Enlighten my mind, that I may know the sins I have committed. Give me the courage to confess them honestly and the grace to be truly sorry for them. Help me to resolve to avoid sin in the future. Amen.'
  },
  'Prayer After Confession': {
    title: 'Prayer After Confession',
    english: 'Thank you, Lord Jesus, for the gift of Your mercy and forgiveness. Help me to live as a new creation, free from sin and filled with Your love. Give me the strength to resist temptation and to follow Your will. May Your grace guide me always. Amen.'
  }
};

/** Questions for an examination of conscience, by commandment. */
export interface ExaminationItem {
  ordinal: string;
  commandment: string;
  questions: string[];
}

export const examinationOfConscience: ExaminationItem[] = [
  {
    ordinal: 'First',
    commandment: 'I am the Lord your God; you shall not have strange gods before me.',
    questions: [
      'Have I put God first in my life?',
      'Have I made idols of money, success, or other things?',
      'Have I practiced superstition or consulted fortune tellers?',
    ],
  },
  {
    ordinal: 'Second',
    commandment: 'You shall not take the name of the Lord your God in vain.',
    questions: [
      'Have I used God\'s name in vain or cursed?',
      'Have I broken promises or vows made to God?',
    ],
  },
  {
    ordinal: 'Third',
    commandment: 'Remember to keep holy the Lord\'s Day.',
    questions: [
      'Have I missed Mass on Sundays or Holy Days of Obligation without a serious reason?',
      'Have I done unnecessary work on Sunday?',
      'Have I set aside time for prayer and rest?',
    ],
  },
  {
    ordinal: 'Fourth',
    commandment: 'Honor your father and your mother.',
    questions: [
      'Have I honored and respected my parents and those in authority?',
      'Have I been disobedient or disrespectful?',
      'Have I neglected my duties to my family?',
    ],
  },
  {
    ordinal: 'Fifth',
    commandment: 'You shall not kill.',
    questions: [
      'Have I harmed others physically or emotionally?',
      'Have I been angry, hateful, or held grudges?',
      'Have I abused drugs or alcohol?',
      'Have I had an abortion or encouraged someone to have one?',
    ],
  },
  {
    ordinal: 'Sixth',
    commandment: 'You shall not commit adultery.',
    questions: [
      'Have I been faithful to my spouse in thought, word, and deed?',
      'Have I engaged in sexual activity outside of marriage?',
      'Have I viewed pornography or engaged in impure thoughts?',
      'Have I respected the dignity of others and their bodies?',
    ],
  },
  {
    ordinal: 'Seventh',
    commandment: 'You shall not steal.',
    questions: [
      'Have I stolen or damaged the property of others?',
      'Have I cheated or been dishonest in business?',
      'Have I paid my debts and fulfilled my obligations?',
    ],
  },
  {
    ordinal: 'Eighth',
    commandment: 'You shall not bear false witness against your neighbor.',
    questions: [
      'Have I lied or deceived others?',
      'Have I gossiped or spread rumors?',
      'Have I damaged the reputation of others?',
    ],
  },
  {
    ordinal: 'Ninth',
    commandment: 'You shall not covet your neighbor\'s wife.',
    questions: [
      'Have I had impure thoughts or desires?',
      'Have I been envious of others\' relationships?',
    ],
  },
  {
    ordinal: 'Tenth',
    commandment: 'You shall not covet your neighbor\'s goods.',
    questions: [
      'Have I been envious or jealous of what others have?',
      'Have I been greedy or materialistic?',
      'Have I been content with what God has given me?',
    ],
  },
];

/** Things worth knowing before you go. */
export const confessionReminders: string[] = [
  'You must confess all mortal sins in kind and number. If you are unsure whether a sin is mortal or venial, it is better to confess it.',
  'The seal of confession is absolute. The priest is bound by the strictest secrecy and cannot reveal anything you confess, even under threat of death.',
  'If you have been away from the sacrament for a long time, do not be afraid. The priest is there to help you, not to judge you.',
  'It is recommended to go to confession at least once a year, but many Catholics go monthly or even weekly for spiritual growth.',
];
