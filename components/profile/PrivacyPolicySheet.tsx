import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Radius, Spacing } from '@/constants/theme';
import { ProfileModalShell } from './ProfileModalShell';

const SECTIONS = [
  {
    title: '1. Overview & Data Controller',
    body: 'PetHorizon ("we", "our", or "us") is dedicated to protecting the privacy and security of your personal information. This Privacy Policy explains what personal and pet-related data we collect, why we collect it, how it is processed and protected, and the rights you have concerning your information when using the PetHorizon mobile application and associated backend services.',
  },
  {
    title: '2. Information We Collect & Why',
    body: 'We collect the following categories of information strictly to provide and enhance application functionality:\n\n• Account & Authentication Data: When you register or sign in using Google Sign-In / OAuth or email credentials (including email OTP verification), we receive your name, email address, profile picture URL, and unique account identifier. We do not access your Google password or private credentials.\n\n• Pet Profiles, Health & Care Logs: Information you enter about your pets (names, species, breeds, gender, date of birth, weight logs, vaccinations, deworming, grooming, medication reminders, recurring meal schedules, walk sessions, health cards, and dietary preferences).\n\n• Family & Caregiver Collaboration: When you create or join a family care circle via invite link or QR code, authorized household members can view and sync shared pet profiles, chore assignments, completion logs, and caregiver activity stats according to the permissions set by the pet owner.\n\n• Wallet, Budgets & Expense Records: Care budgets, expense entries, transaction categories, and your preferred display currency.\n\n• Localization & Timezone Preferences: Your synchronized device timezone and region are automatically used to schedule accurate care reminders and set your default local currency.\n\n• User-Generated Media: Photos of pets or profile images you choose to upload to your pet profile or photo journal.',
  },
  {
    title: '3. Device Permissions & System Access',
    body: 'PetHorizon only requests device permissions necessary for specific in-app features when you choose to use them:\n\n• Camera & Media Library / Storage: Required exclusively when you take or upload photos for pet avatars, profile pictures, or the photo journal, or when you use the QR scanner to join a family care circle. We do not scan or access your private photos or camera without explicit user action.\n\n• Push & Local Notifications: Used to alert you about upcoming or missed pet care routines (meals, walks, medications, grooming, vaccinations) and family care updates. You can manage or disable notifications at any time in your device or in-app notification settings.',
  },
  {
    title: '4. Third-Party Services & Google OAuth',
    body: 'We integrate industry-standard third-party services that adhere to rigorous security standards:\n\n• Google Identity Services (OAuth 2.0): Used for secure authentication. PetHorizon complies with the Google API Services User Data Policy, including Limited Use requirements.\n\n• Google Play Billing: Subscription and in-app purchase transactions are processed securely by Google Play. We never receive or store your credit card numbers, bank accounts, or financial payment details.\n\n• Currency Exchange Rate Lookup: When converting displayed budgets and expenses between currencies, the app fetches anonymous public exchange rates (without sending any personal, account, or pet data) and caches them locally on your device.\n\n• Cloud Infrastructure & Hosting: Secure cloud databases and storage for synchronizing your pet logs and family care circles.\n\nWe do not sell, rent, trade, or monetize your personal or pet data to third parties, data brokers, or advertising networks.',
  },
  {
    title: '5. Data Security & Encryption',
    body: 'We employ industry-standard administrative, physical, and technical safeguards. All data exchanged between the PetHorizon app and our servers is encrypted in transit using Transport Layer Security (TLS 1.2/1.3) and encrypted at rest in secure database infrastructure. Access to backend systems is restricted by strict role-based authentication.',
  },
  {
    title: '6. User Rights, Data Retention & Complete Account Deletion',
    body: 'In strict compliance with Google Play Developer Policy and global data protection regulations (GDPR/CCPA):\n\n• Access & Update: You can view and edit your profile and pet details directly within the app.\n\n• Permanent Account & Data Deletion: You can permanently delete your account at any time directly in the app via Profile > Account Settings > Delete Account. Upon deletion confirmation, your entire user profile, authentication credentials, registered pets, care logs, journal entries, uploaded media, and financial tracking data are permanently and irreversibly purged from our live databases and cloud storage.',
  },
  {
    title: "7. Children's Privacy",
    body: 'PetHorizon is not directed at children under the age of 13 (or 16 in certain jurisdictions). We do not knowingly collect or solicit personal data from children. If we learn that we have inadvertently collected data from a child without verified parental consent, we will promptly delete that information from our records.',
  },
  {
    title: '8. Changes to This Privacy Policy',
    body: 'We may update this Privacy Policy from time to time to reflect modifications in our features, legal requirements, or Google policies. Material changes will be communicated within the app or through the "Last Updated" revision date at the top of this policy.',
  },
  {
    title: '9. Contact Information & Data Protection Inquiries',
    body: 'If you have any questions, concerns, requests regarding data deletion, or inquiries about our data handling practices, please contact us:\n\n• Email: pethorizon2026@gmail.com\n• Application: PetHorizon Support Team',
  },
];

interface PrivacyPolicySheetProps {
  visible: boolean;
  onClose: () => void;
}

export function PrivacyPolicySheet({ visible, onClose }: PrivacyPolicySheetProps) {
  return (
    <ProfileModalShell visible={visible} onClose={onClose} title="Privacy Policy">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.introBanner}>
          <AppText variant="bodySmall" weight="600" color="#6B6257" style={styles.introTitle}>
            Last updated: December 2026
          </AppText>
          <AppText variant="caption" color="#8A8178" style={styles.introSub}>
            This Privacy Policy describes how PetHorizon collects, uses, protects, and handles your personal information and pet data.
          </AppText>
        </View>

        {SECTIONS.map((section) => {
          return (
            <View key={section.title} style={styles.sectionCard}>
              <AppText variant="body" weight="600" color="#2B2A28" style={styles.sectionTitle}>
                {section.title}
              </AppText>
              <AppText variant="bodySmall" color="#6B6257" style={styles.sectionBody}>
                {section.body}
              </AppText>
            </View>
          );
        })}
      </ScrollView>
    </ProfileModalShell>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: Spacing.xl,
    paddingTop: Spacing.sm,
  },
  introBanner: {
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E1D7C7',
  },
  introTitle: { marginBottom: 4 },
  introSub: { lineHeight: 18 },
  sectionCard: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: { marginBottom: 4 },
  sectionBody: { lineHeight: 18 },
});
