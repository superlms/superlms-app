import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Skeleton } from '../../components/Skeleton';
import { FONT_HEADING } from '../../utils/appFont';
import { ROW_LINE } from '../fees/feesLook';
import { SITE } from '../more/siteLook';
import { subjectStyles as look } from '../subjects/SubjectsScreen';
import { Words } from './examUi';

/**
 * What the student's and teacher's Exams, Exam Syllabus and Date Sheet pages
 * share, in the website's look as Marks and Subjects are: how much there is in
 * one card, then the rows of it in another with a line between them. As a
 * skeleton, every word is a bar of its own length.
 */

//  DATE SHEET
//  5   papers
//      2 – 10 Oct 2026
export const CountCard = ({
  kicker,
  count,
  title,
  meta,
  skeleton,
}: {
  kicker: string;
  count: number;
  title: string;
  meta?: string | null;
  skeleton: boolean;
}) => (
  <View style={[look.card, s.count]}>
    <Words skeleton={skeleton} style={look.kicker} numberOfLines={1}>
      {kicker.toUpperCase()}
    </Words>
    <View style={s.countRow}>
      <Words skeleton={skeleton} style={look.total}>
        {count}
      </Words>
      <View style={look.fill}>
        <Words skeleton={skeleton} style={look.summaryTitle}>
          {title}
        </Words>
        {!!meta && (
          <Words skeleton={skeleton} style={look.meta}>
            {meta}
          </Words>
        )}
      </View>
    </View>
  </View>
);

/** A card with a heading of its own: a part of an exam, or a class's papers. */
export const ExamPart = ({
  title,
  note,
  skeleton,
  children,
}: {
  title?: string;
  /** A few words at the heading's end. */
  note?: string;
  skeleton: boolean;
  children: React.ReactNode;
}) => (
  <View style={[look.card, s.part]}>
    {!!title && (
      <View style={s.partHead}>
        <View style={look.fill}>
          <Words skeleton={skeleton} style={s.partTitle}>
            {title}
          </Words>
        </View>
        {!!note && (
          <Words skeleton={skeleton} style={look.meta}>
            {note}
          </Words>
        )}
      </View>
    )}
    {children}
  </View>
);

/** A number on a pale teal tile, before a chapter or an instruction. */
export const NumberTile = ({ n, skeleton }: { n: number; skeleton: boolean }) =>
  skeleton ? (
    <Skeleton width={34} height={34} radius={11} />
  ) : (
    <View style={s.no}>
      <Words style={s.noText}>{n}</Words>
    </View>
  );

export const examStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13 },
  rowLine: { borderTopWidth: 1, borderTopColor: ROW_LINE },
  title: {
    fontFamily: FONT_HEADING,
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: SITE.ink,
  },
  text: { fontSize: 14, lineHeight: 21, color: SITE.text },
  strong: { fontSize: 13.5, lineHeight: 18, fontWeight: '500', color: SITE.text },
});

const s = StyleSheet.create({
  count: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12 },
  countRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 4 },

  part: { paddingHorizontal: 16, paddingVertical: 4 },
  partHead: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 12, paddingBottom: 4 },
  partTitle: {
    fontFamily: FONT_HEADING,
    fontSize: 15.5,
    lineHeight: 21,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: SITE.ink,
  },

  no: {
    minWidth: 34,
    height: 34,
    paddingHorizontal: 6,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  noText: { fontFamily: FONT_HEADING, fontSize: 14, fontWeight: '800', color: SITE.teal700 },
});
