#!/bin/bash

# WordPress Sync File List
# Comment out files you don't want to sync (add # at the beginning of the line)
# Uncomment files you want to sync (remove # from the beginning of the line)

FILES=(
    # SkylerThomasWiki files (commented out)
     #"/Users/paulmarshall/Documents/GitHub/SkylerThomasWiki/00_introduction-pre-final.md"
     #"/Users/paulmarshall/Documents/GitHub/SkylerThomasWiki/01_movement-1-swamp-intro.md"
     #"/Users/paulmarshall/Documents/GitHub/SkylerThomasWiki/02_chapter-01-my-swamp-pre-final.md"
     #"/Users/paulmarshall/Documents/GitHub/SkylerThomasWiki/03_chapter-02-but-then-i-prayed-pre-final.md"
     #"/Users/paulmarshall/Documents/GitHub/SkylerThomasWiki/04_chapter-03-stop-decide-pre-final.md"
     #"/Users/paulmarshall/Documents/GitHub/SkylerThomasWiki/05_chapter-04-dying-changes-pre-final.md"
     #"/Users/paulmarshall/Documents/GitHub/SkylerThomasWiki/06_movement-2-waters-edge-intro.md"
     #"/Users/paulmarshall/Documents/GitHub/SkylerThomasWiki/07_chapter-05-living-waters-edge-pre-final.md"
     #"/Users/paulmarshall/Documents/GitHub/SkylerThomasWiki/08_chapter-06-shadow-grace-pre-final.md"
     #"/Users/paulmarshall/Documents/GitHub/SkylerThomasWiki/09_chapter-07-amazing-grace-pre-final.md"
     #"/Users/paulmarshall/Documents/GitHub/SkylerThomasWiki/10_chapter-08-dig-deeper-pre-final.md"
     #"/Users/paulmarshall/Documents/GitHub/SkylerThomasWiki/11_movement-3-unforced-rhythms-intro.md"
     #"/Users/paulmarshall/Documents/GitHub/SkylerThomasWiki/12_chapter-09-unforced-rhythms-pre-final.md"
     #"/Users/paulmarshall/Documents/GitHub/SkylerThomasWiki/13_chapter-10-deep-roots-pre-final.md"
     #"/Users/paulmarshall/Documents/GitHub/SkylerThomasWiki/14_chapter-11-redemptions-story-pre-final.md"
     #"/Users/paulmarshall/Documents/GitHub/SkylerThomasWiki/15_chapter-12-nothing-wasted-pre-final.md"
     #"/Users/paulmarshall/Documents/GitHub/SkylerThomasWiki/16_chapter-13-devils-run-pre-final.md"
     #"/Users/paulmarshall/Documents/GitHub/SkylerThomasWiki/17_chapter-14-living-moment-pre-final.md"

    # skylerthomas2wiki files (active)
    "/Users/paulmarshall/Documents/GitHub/skylerthomas2wiki/00_introduction-secular.md"
    "/Users/paulmarshall/Documents/GitHub/skylerthomas2wiki/01_movement-1-swamp-intro-secular.md"
    "/Users/paulmarshall/Documents/GitHub/skylerthomas2wiki/02_chapter-01-my-swamp-secular.md"
    "/Users/paulmarshall/Documents/GitHub/skylerthomas2wiki/03_chapter-02-but-then-i-prayed-secular.md"
    "/Users/paulmarshall/Documents/GitHub/skylerthomas2wiki/04_chapter-03-stop-decide-secular.md"
    "/Users/paulmarshall/Documents/GitHub/skylerthomas2wiki/05_chapter-04-dying-changes-secular.md"
    "/Users/paulmarshall/Documents/GitHub/skylerthomas2wiki/06_movement-2-waters-edge-intro-secular.md"
    "/Users/paulmarshall/Documents/GitHub/skylerthomas2wiki/07_chapter-05-living-waters-edge-secular.md"
    "/Users/paulmarshall/Documents/GitHub/skylerthomas2wiki/08_chapter-06-shadow-grace-secular.md"
    "/Users/paulmarshall/Documents/GitHub/skylerthomas2wiki/09_chapter-07-amazing-grace-secular.md"
    "/Users/paulmarshall/Documents/GitHub/skylerthomas2wiki/10_chapter-08-dig-deeper-secular.md"
    "/Users/paulmarshall/Documents/GitHub/skylerthomas2wiki/11_movement-3-unforced-rhythms-intro-secular.md"
    "/Users/paulmarshall/Documents/GitHub/skylerthomas2wiki/12_chapter-09-unforced-rhythms-secular.md"
    "/Users/paulmarshall/Documents/GitHub/skylerthomas2wiki/13_chapter-10-deep-roots-secular.md"
    "/Users/paulmarshall/Documents/GitHub/skylerthomas2wiki/14_chapter-11-redemptions-story-secular.md"
    "/Users/paulmarshall/Documents/GitHub/skylerthomas2wiki/15_chapter-12-nothing-wasted-secular.md"
    "/Users/paulmarshall/Documents/GitHub/skylerthomas2wiki/16_chapter-13-devils-run-secular.md"
    "/Users/paulmarshall/Documents/GitHub/skylerthomas2wiki/17_chapter-14-living-moment-secular.md"
)

# Example: To sync only chapters 1-3, comment out the others:
# FILES=(
#     "00_introduction-pre-final.md"
#     "01_movement-1-swamp-intro.md"
#     "02_chapter-01-my-swamp-pre-final.md"
#     "03_chapter-02-but-then-i-prayed-pre-final.md"
#     "04_chapter-03-stop-decide-pre-final.md"
#     # "05_chapter-04-dying-changes-pre-final.md"  # <-- commented out
#     # "06_movement-2-waters-edge-intro.md"         # <-- commented out
#     ...
# )
