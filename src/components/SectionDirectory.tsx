import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import {
  DIRECTORy_HASH, PAGE_GROUPS, SITE_PAGES, neighbours, pagesInGroup,
  type SitePage,
} from '../lib/sitePages';
