import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { projects } from '../lib/projects';
import { SignalBench } from './SignalBench';
import { TrackRecord } from './TrackRecord';

describe('SignalBench', () => {
  it('shows one pulse per project and reports selections', () => {
    const onOpen = vi.fn();
    const onDomain = vi.fn();
    render(<SignalBench projects={projects} domain="all" onDomain={onDomain} onOpen={onOpen} />);
    expect(screen.getAllByRole('button', { name: /^Open / })).toHaveLength(projects.length);
    fireEvent.click(screen.getByRole('button', { name: /^Open termi-anime/ }));
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ slug: 'termi-anime' }));
    fireEvent.click(screen.getByRole('button', { name: /^Engineering Systems/ }));
    expect(onDomain).toHaveBeenCalledWith('Engineering Systems');
  });
});

describe('TrackRecord', () => {
  it('lists certifications and links coding profiles', () => {
    render(<TrackRecord />);
    const record = within(screen.getByRole('region', { name: 'Certifications and background' }));
    expect(record.getByText('AMD ROCm Certified Associate')).toBeInTheDocument();
    expect(record.getByRole('link', { name: /^LeetCode/ })).toHaveAttribute('href', 'https://leetcode.com/u/gladson_k/');
    expect(record.getByRole('link', { name: /^Codeforces/ })).toHaveAttribute('href', 'https://codeforces.com/profile/gladson-k');
  });
});
