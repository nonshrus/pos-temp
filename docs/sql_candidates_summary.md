# สรุป SQL ที่ยาว / มีความเสี่ยงทำงานช้า

ไฟล์นี้เป็นสรุปสั้น ๆ (ภาษาไทย) ของ SQL ที่ตรวจพบในโค้ด (จาก `docs/sql_candidates.json`) — คัดเฉพาะ top candidates ที่น่ากังวลที่สุดพร้อมคิวรีจริงและคำแนะนำด่วน

---

## 1) promotions.service.ts — item buffet (len 759, score 13) ⚠️
File: `src/modules/promotions/promotions.service.ts` (line ~155)

Query:

```sql
SELECT 
  ibh.hwmwhs as warehouse,
  ibd.bbarcode as barcode,
  item.idesc as idesc,
  ibd.bseqno as seq,
  ibh.hproname AS pro_name,
  ibh.hprounitpset as total_sets
  FROM item_buff_detail as ibd
  LEFT JOIN item_buff_header as ibh on ibh.hwmwhs = ibd.bwmwhs AND ibh.hseqno = ibd.bseqno
  LEFT JOIN item_barcode as ib on ib.barcode = ibd.bbarcode AND ib.baractive = 'Y'
  LEFT JOIN item on item.iprod = ib.parcode
  WHERE ibd.bwmwhs = '${warehouse_code}'
  AND (ibh.hwmwhs, ibh.hseqno) IN (
        SELECT bwmwhs, bseqno
        FROM item_buff_detail
        WHERE bwmwhs = '${warehouse_code}' AND bbarcode = '${barcode}'
      )
```

Why risky: หลาย JOIN + tuple-IN subquery → อาจสแกนข้อมูลจำนวนมากและใช้เวลา
Quick fixes:
- ใช้ JOIN หรือ EXISTS แทน (หลีกเลี่ยง tuple-IN)
- ใช้ parameterized query แทนการใส่ค่าโดยตรง
- เพิ่ม index บน (bwmwhs, bbarcode, bseqno) และ (hwmwhs, hseqno)

---

## 2) cashiers.service.ts — aggregate on-hand (len 644, score 9) ⚠️
File: `src/modules/cashiers/cashiers.service.ts` (line ~886)

Query:

```sql
SELECT
  ibl_parcode AS product_barcode,
  ibl_whsno AS location_code,
  SUM((ibl_qty_beg_bal + ibl_qty_rec) - ibl_qty_iss) AS onhand,
  item_cost.cost_tj as cost 
FROM
  MYWMS2023_CENTER.ibl
  LEFT JOIN warehouse on warehouse.wmwhs = ibl.ibl_whsno
  LEFT JOIN item_cost on ibl.ibl_parcode = item_cost.barcode
WHERE
  warehouse.wmactive = 'Y'
  AND warehouse.wmgroup in ('B', 'D')
  AND ibl_whsno = ${warehouseCode}
  AND ibl_locno = 'stock'
  AND ibl_parcode IS NOT NULL
  AND ibl_parcode != 'null'
  AND ((ibl_qty_beg_bal + ibl_qty_rec) - ibl_qty_iss) > 0
group by
  ibl_parcode
```

Why risky: GROUP BY + aggregation บนตารางขนาดใหญ่ (อาจเป็น cross-database table)
Quick fixes:
- ตรวจ/เพิ่ม index (ibl_whsno, ibl_parcode, ibl_locno)
- พิจารณา pre-aggregate หรือ cache ถ้ารันบ่อย
- รัน EXPLAIN เพื่อดูแผนการดำเนินงาน

---

## 3) order-sales.service.ts — buffet combo SELECT (len 620, score 9) ⚠️
File: `src/modules/order-sales/order-sales.service.ts` (line ~1576)

Query:

```sql
SELECT
  bh.hwmwhs AS warehouse,
  bh.hseqno AS seq,
  bh.hproname AS pro_name,
  bh.hprounitpset AS total_sets,
  bd.bbarcode AS barcode,
  bd.bpunit3 AS price_unit_3
FROM item_buff_header AS bh
JOIN item_buff_detail AS bd 
  ON bd.bwmwhs = bh.hwmwhs AND bd.bseqno = bh.hseqno
WHERE bh.hwmwhs = '${warehouse}'
  AND (bh.hwmwhs, bh.hseqno) IN (
    SELECT bwmwhs, bseqno
    FROM item_buff_detail
    WHERE bwmwhs = '${warehouse}' AND bbarcode = '${item.iprod}'
  )
```

Why risky: JOIN + tuple-IN + เป็นคิวรีที่อาจถูกรันหลายครั้งใน loop → แพงเมื่อหลายไอเท็ม
Quick fixes:
- เปลี่ยนเป็น JOIN/EXISTS และใช้ parameterized queries
- ดึงข้อมูลเป็น batch เพื่อหลีกเลี่ยงรันทีละรายการ
- เพิ่ม index บน (bwmwhs, bbarcode, bseqno)

---

## 4) orders.service.ts — item_buff header lookup (len 341, score 3)
File: `src/modules/order-sales/services/orders.service.ts` (line ~262)

Query:

```sql
SELECT
  ibh.hwmwhs AS warehouse,
  ibh.hseqno AS seq,
  ibh.hproname AS pro_name,
  ibh.hprounitpset AS total_sets
FROM item_buff_detail as ibd
JOIN item_buff_header as ibh on ibh.hseqno = ibd.bseqno
WHERE ibd.bwmwhs = ? AND ibd.bbarcode = ?
```

Quick fixes:
- ตรวจ index บน bwmwhs, bbarcode, bseqno
- รัน EXPLAIN เมื่อต้องการวิเคราะห์

---

## 5) item-free.service.ts — warehouse NOT IN (...) (len 258)
File: `src/modules/item-free/services/item-free.service.ts` (line ~187)

Query:

```sql
SELECT wmwhs AS code, wmdesc AS name
FROM warehouse
WHERE wmwhs NOT IN (${codes || "''"})
  AND wmwhs < 500
  AND wmactive = 'Y'
  AND wmwhs NOT IN ('WBT','WHC','WPT')
```

Quick fixes:
- ใช้ parameterized queries
- ตรวจ index บน warehouse.wmwhs

---

## 6) order-sales.service.ts — INSERT INTO bill_buffet (upsert) (len 429)
File: `src/modules/order-sales/order-sales.service.ts` (line ~1930)

Query:

```sql
INSERT INTO bill_buffet (
  warehouse, no, seq,
  total_sets, set_price, count,
  price, discount, state, created_at
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
ON DUPLICATE KEY UPDATE
  total_sets = VALUES(total_sets),
  set_price = VALUES(set_price),
  count = VALUES(count),
  price = VALUES(price),
  discount = VALUES(discount),
  state = VALUES(state)
```

Quick fixes:
- ดีที่ใช้ parameter placeholders — ตรวจว่า index/pk รองรับ ON DUPLICATE

---

## จุดต้องระวังเพิ่มเติม — FOR UPDATE locks
หลายไฟล์มี `SELECT * FROM bl_detail WHERE sono = ? FOR UPDATE` และ `SELECT * FROM bl_header WHERE sono = ? FOR UPDATE` — เป็นจุดที่อาจบล็อกหาก transaction ยาว

แนะนำโดยสรุป
- เปลี่ยน tuple-IN เป็น JOIN/EXISTS
- Parameterize ทุกคิวรีที่ใช้ string interpolation
- เพิ่ม index บนคอลัมน์ที่ใช้ใน JOIN/WHERE/ORDER BY/IN
- รัน EXPLAIN สำหรับคิวรีที่ช้า และเปิด slow query log เพื่อเก็บหลักฐาน

---

(ไฟล์นี้สร้างจาก `docs/sql_candidates.json` — ถ้าต้องการให้ผมแก้โค้ดตัวอย่างให้เป็น parameterized JOIN/EXISTS บอกไฟล์ที่ต้องการได้เลย)
