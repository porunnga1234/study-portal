export interface Question {
  id: string;
  unit: string;
  page: string;
  question: string;
  answer: string;
  panelAnswer: string;
  aliases: string[];
  choices: string[];
  explanation: string;
  difficulty: 1 | 2 | 3;
}
