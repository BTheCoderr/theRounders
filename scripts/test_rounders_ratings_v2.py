import unittest
from rounders_ratings_v2 import *

class RatingsV2Tests(unittest.TestCase):
    def test_small_sample(self):
        self.assertAlmostEqual(shooting_percentage(2,4,.35),54.5/154)
        self.assertGreater(shooting_percentage(200,400,.35),shooting_percentage(2,4,.35))
    def test_missing(self):
        self.assertIsNone(shooting_percentage(None,None,.35))
        self.assertEqual(weighted_score([(None,8),(2,2)]),2)
        self.assertIsNone(weighted_score([(None,1)]))
    def test_curve(self):
        self.assertEqual([overall_from_percentile(p) for p in (0,.25,.5,.75,.9,1)],[55,60,71,84,93,99])
    def test_robustness(self):
        self.assertAlmostEqual(robust_z(3,[1,2,3,4,1000]),0)
        self.assertEqual(robust_z(3,[3,3,3]),0)
    def test_positions(self):
        a={"playmaking":5,"interiorDefense":0}
        self.assertGreater(position_composite(a,"PG"),position_composite(a,"C"))
    def test_pre_three(self):
        self.assertEqual(position_composite({"shooting":-5,"scoring":2},"PG",True),2)
    def test_overall_separates_specialist_from_star(self):
        specialist = dict(per=15, ws48=.15, ws=8, bpm=2.5, minutes=2500)
        star = dict(per=29, ws48=.28, ws=18, bpm=10, minutes=3200)
        self.assertGreater(calibrated_overall(star, 97, 2016, "NBA"),
                           calibrated_overall(specialist, 99, 2016, "NBA"))
        self.assertLess(calibrated_overall(specialist, 99, 2016, "NBA"), 87)
        self.assertLess(calibrated_overall({**star, "minutes": 100}, 97, 2016, "NBA"), 80)
    def test_overall_missing_advanced_metrics(self):
        self.assertTrue(55 <= calibrated_overall({"minutes":3000}, 95, 1962, "NBA") <= 99)
        self.assertEqual(calibrated_overall({}, 99, 1950, "NBA"), 70)
    def test_display_band_is_monotone(self):
        values = [calibrate_display_band(i/100) for i in range(5500,9901)]
        self.assertEqual(values, sorted(values))
        self.assertEqual((values[0],values[-1]),(55,99))
        self.assertEqual(calibrate_display_band(73),73)
        self.assertEqual(calibrate_display_band(96),96)
        self.assertTrue(82<=calibrate_display_band(81)<=85)
        self.assertTrue(87<=calibrate_display_band(91)<=90)
    def test_percentile_ties(self):
        self.assertEqual(percentile(2,[1,2,2,3]),.5)

if __name__ == "__main__":
    unittest.main()
