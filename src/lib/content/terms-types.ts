export type TermPair = { display: string; spoken: string };

export type TermsFile = {
  greeting: TermPair;
  praise: TermPair;
  salutations: Record<string, TermPair>;
  bodyParts: Record<string, TermPair>;
  exercises: Record<
    string,
    {
      display: string;
      spoken: string;
      instruction: TermPair;
    }
  >;
  ordinals: TermPair[];
  countWords: TermPair[];
  time: {
    tomorrowMorning: TermPair;
    tomorrow: TermPair;
    tomorrowConfirmSuffix: TermPair;
    tomorrowYesClause: TermPair;
  };
  intents: {
    yes: string[];
    noStrong: string[];
    noWeak: string[];
    later: string[];
    painLow: string[];
    painMedium: string[];
    painHigh: string[];
    feedbackDiscomfort: string[];
    feedbackStop: string[];
    feedbackFine: string[];
    painWords: string[];
    mildQualifiers: string[];
  };
};