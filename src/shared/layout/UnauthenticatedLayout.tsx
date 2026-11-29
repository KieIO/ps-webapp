import { Navigate, Outlet } from 'react-router-dom';
import { DOCS_URL, ROUTES } from '@/config/constants';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import styles from './UnauthenticatedLayout.module.scss';

export function UnauthenticatedLayout() {
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);

  if (isAuthenticated) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  return (
    <div className={styles.background}>
      <div className={styles.card}>
        <div className={styles.hero} aria-hidden>
          <img
            className={styles.heroImage}
            src="/assets/login/hero.jpg"
            alt=""
            width={360}
            height={533}
            decoding="async"
          />
        </div>

        <div className={styles.content}>
          <div className={styles.brand}>
            <img
              className={styles.logo}
              src="/assets/logo-pokeslide-full.svg"
              alt="Pokeslide"
              width={116}
              height={16}
            />
          </div>

          <div className={styles.formArea}>
            <div className={styles.intro}>
              <h1 className={styles.title}>Good to see you!</h1>
              <p className={styles.subtitle}>Login by your company email.</p>
            </div>
            <Outlet />
          </div>

          <a className={styles.helpLink} href={DOCS_URL} target="_blank" rel="noreferrer">
            Need a help?
          </a>
        </div>
      </div>
    </div>
  );
}
