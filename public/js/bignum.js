/**
 * BigNum — Infinite-scale floating-point representation { m, e }
 * Normalized so m === 0 (with e = 0) or 1 <= |m| < 10 and e is an integer.
 * Safely handles 30 * 1.55^s far past Number.MAX_VALUE (~1.8e308).
 */
(function (global) {
  'use strict';

  const TSTD = (global.TSTD = global.TSTD || {});

  class BigNum {
    constructor(m = 0, e = 0) {
      if (m instanceof BigNum) {
        this.m = m.m;
        this.e = m.e;
        return;
      }
      if (typeof m === 'object' && m !== null && 'm' in m && 'e' in m) {
        this.m = Number(m.m) || 0;
        this.e = Math.floor(Number(m.e) || 0);
        this.normalize();
        return;
      }
      if (typeof m === 'string') {
        const parsed = BigNum.parse(m);
        this.m = parsed.m;
        this.e = parsed.e;
        return;
      }
      this.m = Number(m) || 0;
      this.e = Math.floor(Number(e) || 0);
      this.normalize();
    }

    static from(val) {
      if (val instanceof BigNum) return new BigNum(val.m, val.e);
      return new BigNum(val);
    }

    static zero() {
      return new BigNum(0, 0);
    }

    static parse(str) {
      const cleaned = String(str).trim().toLowerCase();
      if (!cleaned || cleaned === '0') return new BigNum(0, 0);
      const parts = cleaned.split('e');
      if (parts.length === 2) {
        const m = parseFloat(parts[0]);
        const e = parseInt(parts[1], 10);
        if (!Number.isFinite(m) || !Number.isFinite(e)) return new BigNum(0, 0);
        return new BigNum(m, e);
      }
      const num = parseFloat(cleaned);
      if (!Number.isFinite(num)) return new BigNum(0, 0);
      return new BigNum(num, 0);
    }

    /**
     * Exact power base^exp without IEEE-754 overflow.
     */
    static pow(base, exp) {
      if (exp === 0) return new BigNum(1, 0);
      if (base === 0) return new BigNum(0, 0);
      const totalLog10 = exp * Math.log10(Math.abs(base));
      const e = Math.floor(totalLog10);
      let m = Math.pow(10, totalLog10 - e);
      if (base < 0 && Math.abs(exp % 2) === 1) m = -m;
      return new BigNum(m, e);
    }

    normalize() {
      if (!Number.isFinite(this.m) || !Number.isFinite(this.e) || this.m === 0) {
        this.m = 0;
        this.e = 0;
        return this;
      }
      const sign = this.m < 0 ? -1 : 1;
      const absM = Math.abs(this.m);
      const shift = Math.floor(Math.log10(absM));
      if (shift !== 0) {
        this.m = sign * (absM / Math.pow(10, shift));
        this.e += shift;
      }
      // Guard floating rounding edge like m = 9.999999999999999 -> 10
      if (Math.abs(this.m) >= 10) {
        this.m /= 10;
        this.e += 1;
      } else if (Math.abs(this.m) < 1 && this.m !== 0) {
        this.m *= 10;
        this.e -= 1;
      }
      this.e = Math.floor(this.e);
      return this;
    }

    clone() {
      return new BigNum(this.m, this.e);
    }

    isZero() {
      return this.m === 0;
    }

    cmp(other) {
      const b = BigNum.from(other);
      if (this.m === 0 && b.m === 0) return 0;
      if (this.m === 0) return b.m > 0 ? -1 : 1;
      if (b.m === 0) return this.m > 0 ? 1 : -1;
      if (this.m > 0 && b.m < 0) return 1;
      if (this.m < 0 && b.m > 0) return -1;
      const sign = this.m > 0 ? 1 : -1;
      if (this.e !== b.e) return (this.e > b.e ? 1 : -1) * sign;
      if (Math.abs(this.m - b.m) < 1e-12) return 0;
      return (this.m > b.m ? 1 : -1) * sign;
    }

    gte(other) {
      return this.cmp(other) >= 0;
    }

    gt(other) {
      return this.cmp(other) > 0;
    }

    lt(other) {
      return this.cmp(other) < 0;
    }

    add(other) {
      const b = BigNum.from(other);
      if (this.m === 0) return b;
      if (b.m === 0) return this.clone();
      const diff = this.e - b.e;
      if (diff > 15) return this.clone();
      if (diff < -15) return b;
      if (diff >= 0) {
        return new BigNum(this.m + b.m * Math.pow(10, -diff), this.e);
      }
      return new BigNum(b.m + this.m * Math.pow(10, diff), b.e);
    }

    sub(other) {
      const b = BigNum.from(other);
      return this.add(new BigNum(-b.m, b.e));
    }

    subFloor(other) {
      const res = this.sub(other);
      return res.m < 0 ? BigNum.zero() : res;
    }

    mul(other) {
      const b = BigNum.from(other);
      if (this.m === 0 || b.m === 0) return BigNum.zero();
      return new BigNum(this.m * b.m, this.e + b.e);
    }

    div(other) {
      const b = BigNum.from(other);
      if (b.m === 0) return BigNum.zero();
      if (this.m === 0) return BigNum.zero();
      return new BigNum(this.m / b.m, this.e - b.e);
    }

    /**
     * Safe JS number ratio this / other (useful for progress bars even at 1e5000).
     */
    ratio(other) {
      const b = BigNum.from(other);
      if (b.m === 0 || this.m === 0) return 0;
      const diff = this.e - b.e;
      if (diff > 300) return Infinity;
      if (diff < -300) return 0;
      return (this.m / b.m) * Math.pow(10, diff);
    }

    toNumber() {
      if (this.m === 0) return 0;
      if (this.e > 308) return this.m > 0 ? Infinity : -Infinity;
      if (this.e < -308) return 0;
      return this.m * Math.pow(10, this.e);
    }

    toJSON() {
      return { m: Number(this.m.toPrecision(10)), e: this.e };
    }

    /**
     * Clean Vietnamese Xianxia formatting:
     * < 10.000: standard number
     * 10^4..10^23: Vạn, Ức, Vạn Ức, Kinh, Cai
     * >= 10^24: scientific notation (e.g., 1,52e24 or 4,80e1250)
     */
    format(decimals = 2) {
      if (this.m === 0) return '0';
      const sign = this.m < 0 ? '-' : '';
      const absM = Math.abs(this.m);
      const e = this.e;

      if (e < 0) {
        const val = absM * Math.pow(10, e);
        if (val < 0.01) return sign + val.toExponential(1).replace('.', ',');
        return sign + val.toFixed(decimals).replace('.', ',');
      }

      if (e < 4) {
        const val = absM * Math.pow(10, e);
        if (val < 10 && Math.abs(val - Math.round(val)) > 0.05) {
          return sign + val.toFixed(1).replace('.', ',');
        }
        return sign + Math.floor(val).toLocaleString('vi-VN');
      }

      const units = [
        { minE: 4, maxE: 7, baseE: 4, label: ' Vạn' },
        { minE: 8, maxE: 11, baseE: 8, label: ' Ức' },
        { minE: 12, maxE: 15, baseE: 12, label: ' Vạn Ức' },
        { minE: 16, maxE: 19, baseE: 16, label: ' Kinh' },
        { minE: 20, maxE: 23, baseE: 20, label: ' Cai' }
      ];

      for (let i = 0; i < units.length; i++) {
        const u = units[i];
        if (e >= u.minE && e <= u.maxE) {
          const scaled = absM * Math.pow(10, e - u.baseE);
          const fixed = scaled >= 100 ? scaled.toFixed(1) : scaled.toFixed(decimals);
          return sign + fixed.replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1').replace('.', ',') + u.label;
        }
      }

      // >= 10^24 -> clean scientific notation
      const mStr = absM.toFixed(decimals).replace('.', ',');
      return `${sign}${mStr}e${e.toLocaleString('vi-VN')}`;
    }
  }

  Object.freeze(BigNum.prototype);
  Object.freeze(BigNum);
  TSTD.BigNum = BigNum;
})(window);
