import {
  AlertTriangle, Bell, BookOpen, Boxes, Brain, Bug, Bus, CheckCircle2, Clock, Cloud, Code, Coins, Database, Eye, FileCheck2, Files, Flag, FlaskConical,
  GitFork, Globe2, GraduationCap, HelpCircle, Hourglass, KeyRound, Lightbulb, Link2, LinkSlash, ListOrdered, ListTodo, Lock, MapPin, MessageSquare, Mail,
  Network, Pencil, Play, Plug, Printer, Puzzle, Rocket, RotateCcw, Scissors, Search, Send, Server, Settings2, Shapes, ShieldCheck, Smartphone, Star, Target,
  Terminal, Trophy, User, Users, Wrench, XCircle, type IconType,
} from '@/components/icons';

interface LessonIconKind {
  label: string;
  icon: IconType;
  /** Set only when the icon says something by itself, as a yes or a no in a table. */
  ink?: string;
}

/** The icons a lesson can hold, by the name kept in its text: `:icon[warning]`. */
export const LESSON_ICONS: Record<string, LessonIconKind> = {
  check: { label: 'Oui', icon: CheckCircle2, ink: 'text-tone-tip' },
  no: { label: 'Non', icon: XCircle, ink: 'text-error-ink' },
  idea: { label: 'Idée', icon: Lightbulb },
  target: { label: 'But', icon: Target },
  warning: { label: 'Attention', icon: AlertTriangle },
  question: { label: 'Question', icon: HelpCircle },
  search: { label: 'Chercher', icon: Search },
  eye: { label: 'Observer', icon: Eye },
  brain: { label: 'Réfléchir', icon: Brain },
  tools: { label: 'Réparer', icon: Wrench },
  steps: { label: 'Étapes', icon: ListOrdered },
  tasks: { label: 'À faire', icon: ListTodo },
  practice: { label: 'Pratiquer', icon: FlaskConical },
  verified: { label: 'Vérifier', icon: FileCheck2 },
  flag: { label: 'Arrivée', icon: Flag },
  rocket: { label: 'Lancer', icon: Rocket },
  play: { label: 'Exécuter', icon: Play },
  trophy: { label: 'Réussite', icon: Trophy },
  star: { label: 'Important', icon: Star },
  book: { label: 'Leçon', icon: BookOpen },
  school: { label: 'École', icon: GraduationCap },
  pencil: { label: 'Écrire', icon: Pencil },
  code: { label: 'Code', icon: Code },
  terminal: { label: 'Terminal', icon: Terminal },
  files: { label: 'Fichiers', icon: Files },
  blocks: { label: 'Classes', icon: Boxes },
  cube: { label: 'Objet', icon: Shapes },
  puzzle: { label: 'Assembler', icon: Puzzle },
  split: { label: 'Découper', icon: Scissors },
  fork: { label: 'Variantes', icon: GitFork },
  link: { label: 'Lien', icon: Link2 },
  unlink: { label: 'Détacher', icon: LinkSlash },
  plug: { label: 'Brancher', icon: Plug },
  contract: { label: 'Contrat', icon: FileCheck2 },
  diagram: { label: 'Schéma', icon: Network },
  database: { label: 'Base de données', icon: Database },
  server: { label: 'Serveur', icon: Server },
  cloud: { label: 'Cloud', icon: Cloud },
  web: { label: 'Web', icon: Globe2 },
  phone: { label: 'Téléphone', icon: Smartphone },
  settings: { label: 'Réglages', icon: Settings2 },
  bug: { label: 'Bug', icon: Bug },
  lock: { label: 'Fermé', icon: Lock },
  key: { label: 'Clé', icon: KeyRound },
  shield: { label: 'Protéger', icon: ShieldCheck },
  back: { label: 'Retour', icon: RotateCcw },
  clock: { label: 'Durée', icon: Clock },
  cost: { label: 'Attente', icon: Hourglass },
  money: { label: 'Argent', icon: Coins },
  bell: { label: 'Prévenir', icon: Bell },
  mail: { label: 'E-mail', icon: Mail },
  send: { label: 'Envoyer', icon: Send },
  message: { label: 'Message', icon: MessageSquare },
  printer: { label: 'Imprimer', icon: Printer },
  person: { label: 'Personne', icon: User },
  people: { label: 'Équipe', icon: Users },
  place: { label: 'Endroit', icon: MapPin },
  bus: { label: 'Transport', icon: Bus },
};

export const LESSON_ICON_NAMES = Object.keys(LESSON_ICONS);
