import { createContext, useContext } from 'react';

const ServicesContext = createContext(null);

/** Supplies API services to the tree (real ones in the app, fakes in tests). */
export function ServicesProvider({ services, children }) {
  return <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>;
}

export const useServices = () => {
  const services = useContext(ServicesContext);
  if (!services) throw new Error('useServices must be used inside <ServicesProvider>');
  return services;
};
