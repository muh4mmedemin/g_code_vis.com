import { describe, expect, it } from 'vitest';
import { originFromStock, stockOriginFor, type OriginXY } from '../stockOrigin';
import { VoxelGrid } from '../VoxelGrid';
import { carveRange } from '../carver';
import { parseGcode } from '@/gcode/parser';
import type { StockDefinition } from '@/core/types';

const size = { x: 230, y: 30, z: 20 };

const stockAt = (xy: OriginXY, z: 'top' | 'bottom'): StockDefinition => ({
  shape: 'box',
  size,
  origin: stockOriginFor(xy, z, size),
  material: 'aluminyum',
});

describe('sifir noktasi secimi', () => {
  it('her secimde X0 Y0 blogun secilen noktasina denk gelir', () => {
    for (const x of [-1, 0, 1] as const) {
      for (const y of [-1, 0, 1] as const) {
        const grid = VoxelGrid.fromStock(stockAt({ x, y }, 'top'), 64);
        // Blogun anma (nominal) kenarlari: grid hucre boyuna yuvarlandigi
        // icin + tarafta bir hucreye kadar tasabilir; sifir anma olcuye gore.
        const maxX = grid.min.x + size.x;
        const maxY = grid.min.y + size.y;
        // Secilen noktanin blokta beklenen yeri (min/orta/max) X0/Y0 olmali.
        const pick = (side: number, lo: number, hi: number) =>
          side < 0 ? lo : side > 0 ? hi : (lo + hi) / 2;
        expect(pick(x, grid.min.x, maxX)).toBeCloseTo(0, 6);
        expect(pick(y, grid.min.y, maxY)).toBeCloseTo(0, 6);
      }
    }
  });

  it('Z sifiri alt yuzeyde secilirse blok Z0..Z+boy arasindadir', () => {
    const grid = VoxelGrid.fromStock(stockAt({ x: 0, y: 0 }, 'bottom'), 64);
    expect(grid.bottomZ).toBeCloseTo(0, 6);
    expect(grid.topZ).toBeGreaterThanOrEqual(size.z - 1e-6);
  });

  it('secim stoktan geri okunur', () => {
    for (const x of [-1, 0, 1] as const) {
      for (const y of [-1, 0, 1] as const) {
        for (const z of ['top', 'bottom'] as const) {
          expect(originFromStock(stockAt({ x, y }, z))).toEqual({ xy: { x, y }, z });
        }
      }
    }
  });

  it('sol ust kosede sifirlanmis program blogun icinde isler', () => {
    // X+ ve Y- yonunde ilerleyen program parcasi.
    const r = parseGcode(
      [
        'N8397 G0 X200.531 Y-22.674 S6000 M3',
        'N8399 G0 Z.5',
        'N8401 G1 Z-4. F2000.',
        'N8403 G1 X202.352 Y-23.331',
        'N8429 G1 X218.',
        'N8439 G1 Y-23.5',
      ].join('\n'),
    );
    const grid = VoxelGrid.fromStock(stockAt({ x: -1, y: 1 }, 'top'), 128);
    grid.fill();
    carveRange(grid, r.moves, 0, r.moves.length, { type: 'flat', diameter: 6, fluteLength: 25 });

    const [si, sj] = grid.worldToSurfaceCell(210, -23.4);
    expect(grid.surfaceAt(si, sj)).toBeCloseTo(-4, 3);
    // Kesimin uzaginda blok islenmemis kalir.
    const [ui, uj] = grid.worldToSurfaceCell(50, -15);
    expect(grid.surfaceAt(ui, uj)).toBeCloseTo(grid.topZ, 6);
  });
});
