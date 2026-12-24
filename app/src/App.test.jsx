import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from './App';

const representativeScene = `A: Open the west gate.
[The bell rings.]
B: It is frozen.
C: Try the key.
D: The key is gone.`;

const conflictScene = `A: One.
B: Two.
C: Three.
A: Four.`;

describe('Partbook', () => {
  it('shows the example and cast action on load', () => {
    render(<App />);
    expect(
      screen.getByRole('heading', { name: /partbook/i }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('cast')).toBeInTheDocument();
    expect(screen.getByTestId('edit')).toBeInTheDocument();
    expect(screen.getByText(/the midnight local/i)).toBeInTheDocument();
  });

  it('assigns all six roles when cast for three readers', async () => {
    render(<App />);
    const cast = screen.getByTestId('cast');
    fireEvent.click(cast);
    await waitFor(() => {
      expect(screen.getByTestId('count')).toHaveValue('3');
    });
    // Six distinct role rows are present.
    expect(screen.getByTestId('owner-MIRA')).toBeInTheDocument();
    expect(screen.getByTestId('owner-JUDE')).toBeInTheDocument();
    expect(screen.getByTestId('owner-CASEY')).toBeInTheDocument();
    expect(screen.getByTestId('owner-DANA')).toBeInTheDocument();
    expect(screen.getByTestId('owner-EVE')).toBeInTheDocument();
    expect(screen.getByTestId('owner-FINN')).toBeInTheDocument();
  });

  it('pastes the representative scene and preserves the bracketed direction', async () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('edit'));
    const textarea = screen.getByTestId('script');
    fireEvent.change(textarea, { target: { value: representativeScene } });
    fireEvent.click(screen.getByTestId('apply'));
    await waitFor(() => {
      expect(
        screen.getAllByText(/the bell rings/i).length,
      ).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getByTestId('owner-A')).toBeInTheDocument();
    expect(screen.getByTestId('owner-B')).toBeInTheDocument();
    expect(screen.getByTestId('owner-C')).toBeInTheDocument();
    expect(screen.getByTestId('owner-D')).toBeInTheDocument();
  });

  it('shows two conflicts for A/B first reader, C/D second', async () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('edit'));
    fireEvent.change(screen.getByTestId('script'), {
      target: { value: representativeScene },
    });
    fireEvent.click(screen.getByTestId('apply'));
    await waitFor(() => screen.getByTestId('owner-A'));

    // Limit readers to 2 and assign A/B to Reader 1, C/D to Reader 2.
    fireEvent.change(screen.getByTestId('count'), { target: { value: '2' } });
    fireEvent.change(screen.getByTestId('owner-A'), { target: { value: '0' } });
    fireEvent.change(screen.getByTestId('owner-B'), { target: { value: '0' } });
    fireEvent.change(screen.getByTestId('owner-C'), { target: { value: '1' } });
    fireEvent.change(screen.getByTestId('owner-D'), { target: { value: '1' } });

    await waitFor(() => {
      expect(screen.getByTestId('conflicts')).toHaveTextContent('2');
    });
    // Conflict list references line pairs 1/3 and 4/5.
    expect(screen.getByText(/lines 1 & 3/i)).toBeInTheDocument();
    expect(screen.getByText(/lines 4 & 5/i)).toBeInTheDocument();
  });

  it('pins A and recasts so A+C share Reader 1 and B+D share Reader 2 with zero conflicts', async () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('edit'));
    fireEvent.change(screen.getByTestId('script'), {
      target: { value: representativeScene },
    });
    fireEvent.click(screen.getByTestId('apply'));
    await waitFor(() => screen.getByTestId('owner-A'));

    fireEvent.change(screen.getByTestId('count'), { target: { value: '2' } });
    fireEvent.change(screen.getByTestId('owner-A'), { target: { value: '0' } });
    fireEvent.change(screen.getByTestId('owner-B'), { target: { value: '0' } });
    fireEvent.change(screen.getByTestId('owner-C'), { target: { value: '1' } });
    fireEvent.change(screen.getByTestId('owner-D'), { target: { value: '1' } });

    await waitFor(() => screen.getByTestId('pin-A'));
    fireEvent.click(screen.getByTestId('pin-A'));
    fireEvent.click(screen.getByTestId('cast'));

    await waitFor(() => {
      expect(screen.getByTestId('conflicts')).toHaveTextContent('No conflicts');
    });
    expect(screen.getByTestId('owner-A')).toHaveValue('0');
    expect(screen.getByTestId('owner-C')).toHaveValue('0');
    expect(screen.getByTestId('owner-B')).toHaveValue('1');
    expect(screen.getByTestId('owner-D')).toHaveValue('1');
  });

  it('triggers print when the print button is clicked', async () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    render(<App />);
    fireEvent.click(screen.getByTestId('print'));
    await waitFor(() => {
      expect(printSpy).toHaveBeenCalled();
    });
    printSpy.mockRestore();
  });

  it('keeps A on Reader 1 when switching to three readers and recasting', async () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('edit'));
    fireEvent.change(screen.getByTestId('script'), {
      target: { value: representativeScene },
    });
    fireEvent.click(screen.getByTestId('apply'));
    await waitFor(() => screen.getByTestId('owner-A'));

    fireEvent.change(screen.getByTestId('owner-A'), { target: { value: '0' } });
    fireEvent.click(screen.getByTestId('pin-A'));
    fireEvent.change(screen.getByTestId('count'), { target: { value: '3' } });
    fireEvent.click(screen.getByTestId('cast'));

    await waitFor(() => {
      expect(screen.getByTestId('owner-A')).toHaveValue('0');
    });
  });

  it('identifies a malformed line and retains it for correction', async () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('edit'));
    fireEvent.change(screen.getByTestId('script'), {
      target: { value: 'A first line\nB: second line' },
    });
    fireEvent.click(screen.getByTestId('apply'));
    await waitFor(() => {
      expect(screen.getByTestId('error')).toBeInTheDocument();
    });
    expect(screen.getByTestId('script')).toHaveValue(
      'A first line\nB: second line',
    );
  });

  it('shows at least one true conflict for A,B,C,A with two readers', async () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('edit'));
    fireEvent.change(screen.getByTestId('script'), {
      target: { value: conflictScene },
    });
    fireEvent.click(screen.getByTestId('apply'));
    await waitFor(() => screen.getByTestId('owner-A'));

    fireEvent.change(screen.getByTestId('count'), { target: { value: '2' } });
    fireEvent.click(screen.getByTestId('cast'));

    await waitFor(() => {
      const text = screen.getByTestId('conflicts').textContent;
      expect(text).not.toMatch(/no conflicts/i);
    });
  });
});
