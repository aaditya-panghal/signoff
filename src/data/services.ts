import jdmData from './jdmSites.json';
import type { DeleteDifficulty, ServiceCategory } from '../types';

/**
 * Service directory & JustDeleteMe (MIT License, Copyright 2013-2020 Robb Lewis & JDM Contributors)
 * integration for direct account deletion URLs.
 */
export interface KnownServiceInfo {
  name: string;
  description: string;
  deleteUrl?: string;
  privacyEmail?: string;
  difficulty?: DeleteDifficulty;
  deleteNotes?: string;
  consequence?: string;
}

type JdmTuple = [string, string, DeleteDifficulty, string?];
const jdm = jdmData as unknown as { sites: JdmTuple[]; domains: Record<string, number> };

const KNOWN_SERVICES: Record<string, KnownServiceInfo> = {
  'spotify.com': {
    name: 'Spotify',
    description: 'Music & podcast streaming',
    deleteUrl: 'https://www.spotify.com/account/close/',
    privacyEmail: 'privacy@spotify.com',
    consequence: 'Deletes your playlists, saved library, and listening history.',
  },
  'netflix.com': {
    name: 'Netflix',
    description: 'Video & movie streaming',
    deleteUrl: 'https://www.netflix.com/cancelplan',
    privacyEmail: 'privacy@netflix.com',
    consequence: 'Cancels your subscription and erases profiles and watch history.',
  },
  'github.com': {
    name: 'GitHub',
    description: 'Code hosting & developer platform',
    deleteUrl: 'https://github.com/settings/admin',
    privacyEmail: 'privacy@github.com',
    consequence: 'Permanently deletes your repositories, gists, and commit history.',
  },
  'google.com': {
    name: 'Google',
    description: 'Search, cloud & workspace',
    deleteUrl: 'https://myaccount.google.com/delete-services-or-account',
    consequence: 'Permanently deletes Gmail, Drive files, Photos, and linked apps.',
  },
  'amazon.com': {
    name: 'Amazon',
    description: 'Online shopping & Prime',
    deleteUrl: 'https://www.amazon.com/privacy/data-deletion',
    privacyEmail: 'privacy@amazon.com',
    consequence: 'Closes Prime, order history, Kindle library, and linked AWS accounts.',
  },
  'amazon.in': {
    name: 'Amazon India',
    description: 'Online shopping & Prime',
    deleteUrl: 'https://www.amazon.in/privacy/data-deletion',
    privacyEmail: 'privacy@amazon.in',
    consequence: 'Closes Prime, order history, and digital purchases on Amazon India.',
  },
  'discord.com': {
    name: 'Discord',
    description: 'Voice, video & community chat',
    deleteUrl: 'https://support.discord.com/hc/en-us/articles/212500837',
    privacyEmail: 'privacy@discord.com',
    consequence: 'Removes your profile, servers you own, and direct message access.',
  },
  'notion.so': {
    name: 'Notion',
    description: 'Notes, docs & workspace',
    deleteUrl: 'https://www.notion.so/my-account',
    privacyEmail: 'privacy@makenotion.com',
    consequence: 'Permanently deletes all your Notion workspaces, docs, and databases.',
  },
  'figma.com': {
    name: 'Figma',
    description: 'Collaborative interface design',
    deleteUrl: 'https://help.figma.com/hc/en-us/articles/360039829094',
    privacyEmail: 'privacy@figma.com',
  },
  'x.com': {
    name: 'X (Twitter)',
    description: 'Social network & microblogging',
    deleteUrl: 'https://x.com/settings/deactivate',
    privacyEmail: 'privacy@x.com',
  },
  'twitter.com': {
    name: 'X (Twitter)',
    description: 'Social network & microblogging',
    deleteUrl: 'https://x.com/settings/deactivate',
    privacyEmail: 'privacy@x.com',
  },
  'instagram.com': {
    name: 'Instagram',
    description: 'Photo & short-video social network',
    deleteUrl: 'https://www.instagram.com/accounts/remove/request/permanent/',
  },
  'facebook.com': {
    name: 'Facebook',
    description: 'Social networking platform',
    deleteUrl: 'https://www.facebook.com/help/delete_account',
  },
  'linkedin.com': {
    name: 'LinkedIn',
    description: 'Professional networking & jobs',
    deleteUrl: 'https://www.linkedin.com/mypreferences/d/manage-account',
  },
  'reddit.com': {
    name: 'Reddit',
    description: 'Community forums & discussions',
    deleteUrl: 'https://www.reddit.com/settings/',
    privacyEmail: 'privacy@reddit.com',
  },
  'dropbox.com': {
    name: 'Dropbox',
    description: 'Cloud file storage & sync',
    deleteUrl: 'https://www.dropbox.com/account/delete',
    privacyEmail: 'privacy@dropbox.com',
  },
  'slack.com': {
    name: 'Slack',
    description: 'Team messaging & channels',
    deleteUrl: 'https://slack.com/help/articles/204475027',
    privacyEmail: 'privacy@slack.com',
  },
  'openai.com': {
    name: 'OpenAI',
    description: 'AI assistant & developer APIs',
    deleteUrl: 'https://privacy.openai.com/',
    privacyEmail: 'privacy@openai.com',
  },
  'anthropic.com': {
    name: 'Anthropic',
    description: 'Claude AI & developer platform',
    deleteUrl: 'https://privacy.anthropic.com/',
    privacyEmail: 'privacy@anthropic.com',
  },
  'uber.com': {
    name: 'Uber',
    description: 'Ridesharing & food delivery',
    deleteUrl: 'https://myprivacy.uber.com/privacy/deleteyouraccount',
  },
  'airbnb.com': {
    name: 'Airbnb',
    description: 'Vacation rentals & stays',
    deleteUrl: 'https://www.airbnb.com/account-delete',
    privacyEmail: 'dpo@airbnb.com',
  },
  'steampowered.com': {
    name: 'Steam',
    description: 'PC gaming storefront & library',
    deleteUrl: 'https://help.steampowered.com/en/wizard/HelpDeleteAccount',
  },
  'twitch.tv': {
    name: 'Twitch',
    description: 'Live game & creator streaming',
    deleteUrl: 'https://www.twitch.tv/user/delete-account',
    privacyEmail: 'privacy@twitch.tv',
  },
  'adobe.com': {
    name: 'Adobe',
    description: 'Creative Cloud & PDF tools',
    deleteUrl: 'https://account.adobe.com/privacy',
    privacyEmail: 'privacy@adobe.com',
  },
  'canva.com': {
    name: 'Canva',
    description: 'Online graphic design tool',
    deleteUrl: 'https://www.canva.com/settings/your-account',
    privacyEmail: 'privacy@canva.com',
  },
  'zoom.us': {
    name: 'Zoom',
    description: 'Video conferencing & meetings',
    deleteUrl: 'https://zoom.us/account',
    privacyEmail: 'privacy@zoom.us',
  },
  'paypal.com': {
    name: 'PayPal',
    description: 'Online payments & transfers',
    deleteUrl: 'https://www.paypal.com/myaccount/settings/',
  },
  'coinbase.com': {
    name: 'Coinbase',
    description: 'Cryptocurrency exchange & wallet',
    deleteUrl: 'https://www.coinbase.com/settings/account_activity',
    privacyEmail: 'privacy@coinbase.com',
  },
  'medium.com': {
    name: 'Medium',
    description: 'Online publishing & articles',
    deleteUrl: 'https://medium.com/me/settings',
    privacyEmail: 'privacy@medium.com',
  },
  'substack.com': {
    name: 'Substack',
    description: 'Independent newsletters & writing',
    deleteUrl: 'https://substack.com/settings',
    privacyEmail: 'privacy@substack.com',
  },
  'vercel.com': {
    name: 'Vercel',
    description: 'Frontend cloud & hosting',
    deleteUrl: 'https://vercel.com/account',
    privacyEmail: 'privacy@vercel.com',
  },
  'netlify.com': {
    name: 'Netlify',
    description: 'Web hosting & serverless',
    deleteUrl: 'https://app.netlify.com/user/settings',
    privacyEmail: 'privacy@netlify.com',
  },
  'cloudflare.com': {
    name: 'Cloudflare',
    description: 'DNS, CDN & web security',
    deleteUrl: 'https://dash.cloudflare.com/profile',
    privacyEmail: 'privacy@cloudflare.com',
  },
  'coursera.org': {
    name: 'Coursera',
    description: 'Online courses & certifications',
    deleteUrl: 'https://www.coursera.org/account-settings',
    privacyEmail: 'privacy@coursera.org',
  },
  'udemy.com': {
    name: 'Udemy',
    description: 'Online video learning marketplace',
    deleteUrl: 'https://www.udemy.com/user/close-account/',
    privacyEmail: 'privacy@udemy.com',
  },
  'duolingo.com': {
    name: 'Duolingo',
    description: 'Language learning app',
    deleteUrl: 'https://drive-thru.duolingo.com/',
    privacyEmail: 'privacy@duolingo.com',
  },
  'pinterest.com': {
    name: 'Pinterest',
    description: 'Visual discovery & bookmarking',
    deleteUrl: 'https://www.pinterest.com/settings/account-settings/',
    privacyEmail: 'privacy-support@pinterest.com',
  },
  'snapchat.com': {
    name: 'Snapchat',
    description: 'Messaging & ephemeral media',
    deleteUrl: 'https://accounts.snapchat.com/accounts/delete_account',
  },
  'tiktok.com': {
    name: 'TikTok',
    description: 'Short-form video platform',
    deleteUrl: 'https://www.tiktok.com/setting',
    privacyEmail: 'privacy@tiktok.com',
  },
  'claude.com': {
    name: 'Claude',
    description: 'AI assistant by Anthropic',
    privacyEmail: 'privacy@anthropic.com',
  },
  'perplexity.ai': {
    name: 'Perplexity',
    description: 'AI answer & search engine',
    privacyEmail: 'privacy@perplexity.ai',
  },
  'meta.com': {
    name: 'Meta',
    description: 'Meta accounts & VR services',
    privacyEmail: 'privacy@meta.com',
  },
  'splitwise.com': {
    name: 'Splitwise',
    description: 'Shared expense & bill splitting',
    privacyEmail: 'support@splitwise.com',
  },
  'strava.com': {
    name: 'Strava',
    description: 'Fitness & activity tracking',
    privacyEmail: 'privacy@strava.com',
  },
  'ratatype.com': {
    name: 'Ratatype',
    description: 'Online typing tutor & tests',
    privacyEmail: 'support@ratatype.com',
  },
};

function lookupJdm(domain: string): JdmTuple | undefined {
  const clean = domain.toLowerCase().replace(/^www\./, '');
  const idx = jdm.domains[clean];
  if (idx !== undefined) return jdm.sites[idx];
  return undefined;
}

export function isKnownAccountDomain(domain: string): boolean {
  if (domain === 'substack.com' || domain === 'medium.com') return false;
  return domain in KNOWN_SERVICES || lookupJdm(domain) !== undefined;
}

function titleCaseDomain(domain: string): string {
  const base = domain.split('.')[0] || domain;
  return base.charAt(0).toUpperCase() + base.slice(1);
}

export function resolveServiceInfo(
  domain: string,
  category: ServiceCategory
): KnownServiceInfo {
  const known = KNOWN_SERVICES[domain];
  const jdmEntry = lookupJdm(domain);

  if (known || jdmEntry) {
    return {
      name: known?.name || jdmEntry?.[0] || titleCaseDomain(domain),
      description:
        known?.description ||
        (category === 'junk' ? 'Marketing, promo & automated mail' : 'Online service account'),
      deleteUrl: jdmEntry?.[1] || known?.deleteUrl,
      difficulty: jdmEntry?.[2],
      deleteNotes: jdmEntry?.[3],
      consequence: known?.consequence,
    };
  }

  return {
    name: titleCaseDomain(domain),
    description: category === 'junk' ? 'Marketing, promo & automated mail' : 'Online service account',
  };
}

export function getDeleteRedirectUrl(service: {
  name: string;
  domain: string;
  deleteUrl?: string;
}): string {
  if (service.deleteUrl) return service.deleteUrl;
  const query = `${service.name} (${service.domain}) delete account`;
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}
