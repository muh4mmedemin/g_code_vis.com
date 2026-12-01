import type { Vec3 } from '@/core/types';

/**
 * G-code sifirinin (X0 Y0) blogun neresinde oldugu, UST GORUNUSTE:
 * x: -1 sol, 0 orta, 1 sag — y: -1 alt (on), 0 orta, 1 ust (arka).
 *
 * CAM programlari sifiri cogu zaman bir koseye koyar; ornegin X+ ve Y-
 * yonunde ilerleyen bir program "sol ust" kosede sifirlanmistir. Yanlis
 * nokta secilirse kesimler blogun disina duser ve hicbir sey islenmez.
 */
export interface OriginXY {
  x: -1 | 0 | 1;
  y: -1 | 0 | 1;
}

/** Z sifiri: blogun ust yuzeyi mi alt yuzeyi mi. */
export type OriginZ = 'top' | 'bottom';

/**
 * Secimden stok origin'ini hesaplar. Stok origin'i, blogun UST-ORTA
 * noktasinin G-code koordinatidir (bkz. VoxelGrid.fromStock); secilen nokta
 * sifira gelsin diye blok ters yonde yarim boy kaydirilir. Z sifiri alt
 * yuzeydeyse blogun ustu +Z'dedir.
 */
export function stockOriginFor(xy: OriginXY, z: OriginZ, size: Vec3): Vec3 {
  return {
    x: (-xy.x * size.x) / 2,
    y: (-xy.y * size.y) / 2,
    z: z === 'bottom' ? size.z : 0,
  };
}

/** Stok origin'inden secimi geri cikarir (form sahnedeki blogu gostersin diye). */
export function originFromStock(stock: { size: Vec3; origin: Vec3 }): {
  xy: OriginXY;
  z: OriginZ;
} {
  const axis = (offset: number, size: number): -1 | 0 | 1 => {
    if (size <= 0) return 0;
    const ratio = -offset / (size / 2);
    return ratio > 0.5 ? 1 : ratio < -0.5 ? -1 : 0;
  };
  return {
    xy: { x: axis(stock.origin.x, stock.size.x), y: axis(stock.origin.y, stock.size.y) },
    z: stock.origin.z > 1e-6 ? 'bottom' : 'top',
  };
}
