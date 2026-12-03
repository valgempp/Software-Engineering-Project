import { Link } from 'react-router';
import { APP_NAME } from '../app-name';

const links = [
  { to: '/models', label: 'Browse models' },
  { to: '/ranking', label: 'Ranking' },
  { to: '/compare', label: 'Compare' },
  { to: '/suggestions', label: 'Suggestions' },
  { to: '/news', label: 'News' },
];

export default function HomePage() {
  return (
    <section className="py-12 text-center">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        {APP_NAME}
      </h1>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {links.map(({ to, label }) => (
          <Link
            key={to}
            to={to}
            className="rounded-md bg-indigo-600 px-5 py-2.5 font-medium text-white hover:bg-indigo-700"
          >
            {label}
          </Link>
        ))}
      </div>
    </section>
  );
}
