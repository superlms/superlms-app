import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { DocHeader } from './docUi';
import { SITE, SITE_TINTS, SiteHero, SiteLabel, SitePage, SiteTile } from './siteLook';
import VectorIcon from '../../components/VectorIcon';
import { FONT_HEADING } from '../../utils/appFont';
import { getStoredRole } from '../../api/authApi';

/**
 * "More" hub, in the website's look (./siteLook) and its bolder build: a teal
 * hero card on top — for a teacher it is Upload Copy, their main thing here,
 * with an Open button; for a student a few words on what More holds — then
 * "School & app": the read-only info pages (About App, School Info, the rules
 * and the policies) as tiles two to a row, each with its icon on a tinted
 * square, its name and a line on what it holds.
 */

interface MoreItem {
  title: string;
  description: string;
  icon: string;
  route: string;
}

const ITEMS: MoreItem[] = [
  {
    title: 'About App',
    description: 'App details and version',
    icon: 'information-circle-outline',
    route: 'AboutAppMore',
  },
  {
    title: 'School Info',
    description: 'Contacts, address and team',
    icon: 'school-outline',
    route: 'SchoolInfoMore',
  },
  {
    title: 'Rules & Regulations',
    description: 'School rules to follow',
    icon: 'shield-checkmark-outline',
    route: 'RulesRegulationsMore',
  },
  {
    title: 'Terms & Conditions',
    description: 'Terms of our services',
    icon: 'document-text-outline',
    route: 'TermsConditionsMore',
  },
  {
    title: 'Privacy Policy',
    description: 'How your data is used',
    icon: 'lock-closed-outline',
    route: 'PrivacyPolicyMore',
  },
  {
    title: 'Terms of Use',
    description: 'Rules for using the app',
    icon: 'reader-outline',
    route: 'TermsOfUseMore',
  },
];

const SIDE = 20;
const GAP = 12;

const MoreScreen = () => {
  const navigation = useNavigation<any>();
  const { width } = useWindowDimensions();
  const [isTeacher, setIsTeacher] = useState(false);

  useEffect(() => {
    let live = true;
    getStoredRole().then(r => {
      if (live) setIsTeacher(r === 'teacher');
    });
    return () => {
      live = false;
    };
  }, []);

  const tileWidth = Math.floor((width - SIDE * 2 - GAP) / 2);

  return (
    <SitePage>
      <DocHeader title="More" onBackPress={() => navigation.goBack()} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
        {isTeacher ? (
          // A teacher's exam copies, above everything else.
          <TouchableOpacity activeOpacity={0.85} onPress={() => navigation.navigate('UploadCopyScreen')}>
            <SiteHero>
              <View style={s.heroRow}>
                <View style={s.heroIcon}>
                  <VectorIcon iconSet="Ionicons" iconName="document-attach-outline" size={26} color={SITE.white} />
                </View>
                <View style={s.heroBody}>
                  <Text style={s.heroKicker}>For teachers</Text>
                  <Text style={s.heroTitle}>Upload Copy</Text>
                </View>
              </View>
              <Text style={s.heroText}>
                Students' answer sheets, exam by exam — pick the exam and class, then add each student's copy.
              </Text>
              <View style={s.heroButton}>
                <Text style={s.heroButtonText}>Open</Text>
                <VectorIcon iconSet="Ionicons" iconName="arrow-forward" size={15} color={SITE.teal700} />
              </View>
            </SiteHero>
          </TouchableOpacity>
        ) : (
          <SiteHero>
            <View style={s.heroRow}>
              <View style={s.heroIcon}>
                <VectorIcon iconSet="Ionicons" iconName="apps-outline" size={26} color={SITE.white} />
              </View>
              <View style={s.heroBody}>
                <Text style={s.heroKicker}>SuperLMS</Text>
                <Text style={s.heroTitle}>Everything else</Text>
              </View>
            </View>
            <Text style={s.heroText}>
              Your school's details and team, its rules, and how the app works and keeps your data.
            </Text>
          </SiteHero>
        )}

        <SiteLabel>School & app</SiteLabel>
        <View style={s.grid}>
          {ITEMS.map((item, i) => (
            <SiteTile
              key={item.route}
              icon={item.icon}
              title={item.title}
              description={item.description}
              tint={SITE_TINTS[i % SITE_TINTS.length]}
              width={tileWidth}
              onPress={() => navigation.navigate(item.route)}
            />
          ))}
        </View>
      </ScrollView>
    </SitePage>
  );
};

export default MoreScreen;

const s = StyleSheet.create({
  scroll: { paddingHorizontal: SIDE, paddingTop: 18, paddingBottom: 40, gap: 16 },

  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  heroBody: { flex: 1 },
  heroKicker: {
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.75)',
  },
  heroTitle: {
    marginTop: 2,
    fontFamily: FONT_HEADING,
    fontSize: 22,
    lineHeight: 27,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: SITE.white,
  },
  heroText: { marginTop: 14, fontSize: 13.5, lineHeight: 20, color: 'rgba(255,255,255,0.88)' },
  heroButton: {
    marginTop: 16,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    height: 40,
    borderRadius: 999,
    backgroundColor: SITE.white,
  },
  heroButtonText: { fontSize: 14, fontWeight: '700', color: SITE.teal700 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
});
