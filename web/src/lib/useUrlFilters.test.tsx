import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { useUrlFilters } from './useUrlFilters';

function setup(route: string) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
  );
  return renderHook(
    () => {
      const [params, setFilters] = useUrlFilters();
      return { search: params.toString(), setFilters, navigate: useNavigate() };
    },
    { wrapper },
  ).result;
}

describe('useUrlFilters', () => {
  it('sets and removes parameters and keeps the others', () => {
    const result = setup('/?a=1&b=2');
    act(() => result.current.setFilters({ b: '', c: '3' }));
    expect(result.current.search).toBe('a=1&c=3');
  });

  it('combines changes made before a re-render', () => {
    const result = setup('/');
    act(() => {
      result.current.setFilters({ a: '1' });
      result.current.setFilters({ b: '2' });
    });
    expect(result.current.search).toBe('a=1&b=2');
  });

  it('starts from the URL again after another navigation', () => {
    const result = setup('/?a=1');
    act(() => result.current.setFilters({ b: '2' }));
    act(() => void result.current.navigate('/?z=9'));
    act(() => result.current.setFilters({ c: '3' }));
    expect(result.current.search).toBe('z=9&c=3');
  });
});
