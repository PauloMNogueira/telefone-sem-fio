None.

Note: the byte-for-byte storage test (acceptance 4) first grades one card so that `fc.states`/`fc.daily` already exist; on a brand-new profile, undoing the very first grade leaves `fc.states` as `{}` and `fc.daily` as `newSeen: 0` instead of absent keys. Behaviourally equivalent.

— Dwight, Implementer, Day 5
